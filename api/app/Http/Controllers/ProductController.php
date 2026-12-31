<?php

namespace App\Http\Controllers;

use App\Models\Product;
use App\Services\OrderStock;
use App\Support\MinimumOrderQuantity;
use App\Support\MoneyConverter;
use App\Support\ProductImageSource;
use App\Support\ProductPhotos;
use App\Support\PublicMediaUrl;
use App\Support\SearchWords;
use App\Support\StorefrontPage;
use App\Support\UniqueSlug;
use Exception;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\ValidationException;

class ProductController extends Controller
{
    public function getProductsPublic(Request $request)
    {
        try {
            $query = DB::table('products as p')
                ->join('categories as c', 'p.category_id', '=', 'c.id')
                ->leftJoin('brands as b', 'p.brand_id', '=', 'b.id')
                ->leftJoin('product_images as pi', function ($join) {
                    $join->on('p.id', '=', 'pi.product_id')
                        ->where('pi.is_primary', '=', true)
                        ->whereNull('pi.deleted_at');
                })
                ->whereNull('p.deleted_at')
                ->whereNull('c.deleted_at')
                ->where(function ($q) {
                    $q->whereNull('p.brand_id')->orWhereNull('b.deleted_at');
                })
                ->where('p.status', 'active')
                ->where('c.is_active', true)
                ->select(
                    'p.*',
                    'c.name as category_name',
                    'b.name as brand_name',
                    DB::raw('COALESCE(pi.image_url, pi.path) as primary_image')
                );

            // A main category also shows the products of its sub-categories.
            $category = $request->filled('category_id') ? (int) $request->category_id : $request->input('category');
            if (filled($category)) {
                $query->leftJoin('categories as parent', 'c.parent_id', '=', 'parent.id')
                    ->where(fn ($q) => is_numeric($category)
                        ? $q->where('c.id', (int) $category)->orWhere('c.parent_id', (int) $category)
                        : $q->where('c.slug', $category)->orWhere('parent.slug', $category));
            }

            if ($request->filled('brand_id')) {
                $query->where('p.brand_id', (int) $request->brand_id);
            } elseif ($request->filled('brand')) {
                $br = $request->input('brand');
                if (is_numeric($br)) {
                    $query->where('p.brand_id', (int) $br);
                } else {
                    $query->where('b.slug', $br);
                }
            }

            if ($request->filled('ids')) {
                // Products the customer already knows (recently viewed, wishlist) stay, marked as out of stock.
                $query->whereIn('p.id', array_map('intval', array_slice(explode(',', (string) $request->input('ids')), 0, 100)));
            }

            if (! $request->filled('ids')) {
                OrderStock::hideSoldOut($query, 'p');
            }

            if ($request->filled('search')) {
                SearchWords::apply($query, (string) $request->input('search'), ! in_array($request->input('sort'), ['new', 'price_asc', 'price_desc'], true));
            }

            // The colours to offer as a filter: those of every product found so far, before one is picked.
            $colors = DB::table('product_images')->whereNull('deleted_at')
                ->whereIn('product_id', (clone $query)->reorder()->select('p.id'))
                ->whereNotNull('color')->where('color', '!=', '')
                ->distinct()->orderBy('color')->pluck('color');

            if ($request->filled('color')) {
                $query->whereExists(fn ($q) => $q->selectRaw('1')->from('product_images as ci')
                    ->whereColumn('ci.product_id', 'p.id')->whereNull('ci.deleted_at')->where('ci.color', $request->input('color')));
            }

            $sort = $request->input('sort');
            $priceLimits = array_filter(['>=' => $request->input('min_price'), '<=' => $request->input('max_price')], 'is_numeric');
            if ($priceLimits !== [] || in_array($sort, ['price_asc', 'price_desc'], true)) {
                $query->leftJoin('currencies as price_cur', function ($join) {
                    $join->on(DB::raw('UPPER(price_cur.code)'), '=', DB::raw('UPPER(p.currency_code)'))
                        ->whereNull('price_cur.deleted_at');
                });
            }
            // Limits are in the currency they were typed in, whose prices are rounded for display. Changing the
            // currency on screen later does not change what was asked. Older apps only send currency_id.
            $currencies = DB::table('currencies')->whereNull('deleted_at');
            $shown = $priceLimits === [] ? null : ($request->filled('price_currency')
                ? (clone $currencies)->where('code', strtoupper((string) $request->input('price_currency')))->first()
                : null) ?? $currencies->find((int) $request->input('currency_id'));
            foreach ($priceLimits as $operator => $limit) {
                $rounding = 0.5 / (10 ** (int) ($shown->decimal_places ?? 0)) * ($operator === '>=' ? -1 : 1);
                $query->whereRaw("(p.price * COALESCE(price_cur.rate_to_tzs, 1)) {$operator} (? + 0)", [((float) $limit + $rounding) * (float) ($shown->rate_to_tzs ?? 1)]);
            }
            match ($sort) {
                'new' => $query->orderByDesc('p.id'),
                'price_asc' => $query->orderByRaw('(p.price * COALESCE(price_cur.rate_to_tzs, 1)) ASC')->orderBy('p.id'),
                'price_desc' => $query->orderByRaw('(p.price * COALESCE(price_cur.rate_to_tzs, 1)) DESC')->orderByDesc('p.id'),
                default => $query->orderBy('p.sort_order')->orderBy('p.name')->orderBy('p.id'),
            };

            $perPage = min(max((int) $request->input('per_page', 24), 1), 100);

            // `currency_id` is accepted for storefront parity (cart/checkout).
            $products = $query->paginate($perPage);
            $this->attachGalleryImagesToCollection($products);
            $products->getCollection()->transform(fn ($row) => $this->enrichProductPricing($row));
            OrderStock::showFree($products->getCollection());

            return response()->json([
                'message' => 'Products fetched successfully',
                'products' => $products,
                'colors' => $colors,
            ], 200);
        } catch (Exception $e) {
            Log::error('Error fetching public products: '.$e->getMessage());

            return response()->json(['error' => 'Error fetching products'], 500);
        }
    }

    public function getProductPublic(string $identifier)
    {
        try {
            $product = $this->findPublicProductRow($identifier);

            if (! $product) {
                return response()->json(['error' => 'Product not found'], 404);
            }

            $productId = (int) $product->id;

            $images = DB::table('product_images')
                ->where('product_id', $productId)
                ->whereNull('deleted_at')
                ->orderBy('sort_order')
                ->get()
                ->map(fn ($img) => $this->mapProductImageRow($img));

            $product->primary_image = ProductPhotos::main([$productId])[$productId] ?? null;
            OrderStock::showFree([$product]);

            return response()->json([
                'message' => 'Product fetched successfully',
                'product' => $product = $this->enrichProductPricing($product),
                'images' => $images,
                'about' => StorefrontPage::about((object) $product, $images->map(fn ($image) => (object) $image)),
            ], 200);
        } catch (Exception $e) {
            Log::error('Error fetching product: '.$e->getMessage());

            return response()->json(['error' => 'Error fetching product'], 500);
        }
    }

    /** Reviews on one page. */
    private const REVIEWS = 10;

    /** GET getProductReviews/{product}?page=1: newest first, with the number and average of all of them. */
    public function getProductReviewsPublic(string $identifier)
    {
        try {
            $product = $this->findPublicProductRow($identifier, true);

            if (! $product) {
                return response()->json(['error' => 'Product not found'], 404);
            }

            $reviews = DB::table('product_reviews as pr')
                ->join('users as u', 'pr.user_id', '=', 'u.id')
                ->where('pr.product_id', $product->id)
                ->where('pr.is_approved', true)
                ->whereNull('pr.deleted_at');
            $all = (clone $reviews)->selectRaw('COUNT(*) as total, AVG(pr.rating) as average')->first();
            // The first page of the shop asks from the inside: its own page number is not ours.
            $page = request()->is('api/v1/getProductReviews/*') ? max(1, (int) request()->query('page', 1)) : 1;

            return response()->json([
                'reviews' => $reviews->orderByDesc('pr.created_at')->orderByDesc('pr.id')->forPage($page, self::REVIEWS)
                    ->get(['pr.id', 'pr.rating', 'pr.title', 'pr.body', 'pr.created_at', 'u.name as customer_name']),
                'total' => (int) $all->total,
                'average' => $all->total ? round((float) $all->average, 1) : null,
            ], 200);
        } catch (Exception $e) {
            Log::error('Error fetching product reviews: '.$e->getMessage());

            return response()->json(['error' => 'Error fetching reviews'], 500);
        }
    }

    /**
     * @param  bool  $minimal  When true, only selects p.id (lighter query for review resolution).
     * @return object|null
     */
    protected function findPublicProductRow(string $identifier, bool $minimal = false)
    {
        $query = DB::table('products as p')
            ->join('categories as c', 'p.category_id', '=', 'c.id')
            ->leftJoin('brands as b', 'p.brand_id', '=', 'b.id')
            ->whereNull('p.deleted_at')
            ->whereNull('c.deleted_at')
            ->where(function ($q) {
                $q->whereNull('p.brand_id')->orWhereNull('b.deleted_at');
            })
            ->where('p.status', 'active')
            ->where('c.is_active', true);

        if (ctype_digit($identifier)) {
            $query->where('p.id', (int) $identifier);
        } else {
            $query->where('p.slug', $identifier);
        }

        if ($minimal) {
            return $query->select('p.id')->first();
        }

        return $query->select(
            'p.*',
            'c.name as category_name',
            'c.slug as category_slug',
            'b.name as brand_name',
            'b.slug as brand_slug'
        )->first();
    }

    public function getProducts(Request $request)
    {
        try {
            $query = DB::table('products as p')
                ->join('categories as c', 'p.category_id', '=', 'c.id')
                ->leftJoin('brands as b', 'p.brand_id', '=', 'b.id')
                ->leftJoin('product_images as pi', function ($join) {
                    $join->on('p.id', '=', 'pi.product_id')
                        ->where('pi.is_primary', '=', true)
                        ->whereNull('pi.deleted_at');
                })
                ->whereNull('p.deleted_at')
                ->whereNull('c.deleted_at')
                ->select(
                    'p.*',
                    'c.name as category_name',
                    'b.name as brand_name',
                    DB::raw('COALESCE(pi.image_url, pi.path) as primary_image')
                );

            if ($request->filled('search')) {
                $s = '%'.$request->search.'%';
                $query->where(function ($q) use ($s) {
                    $q->where('p.name', 'like', $s);
                });
            }

            if ($request->filled('status')) {
                $query->where('p.status', $request->status);
            }

            if ($request->filled('stock_band')) {
                switch ($request->stock_band) {
                    case 'out':
                        $query->where('p.stock_quantity', '=', 0);
                        break;
                    case 'low':
                        $query->where('p.stock_quantity', '>', 0)->where('p.stock_quantity', '<=', 5);
                        break;
                    case 'ok':
                        $query->where('p.stock_quantity', '>', 5);
                        break;
                }
            }

            $products = $query->orderBy('p.id', 'desc')->paginate(30);
            $products->getCollection()->transform(function ($row) {
                $row->primary_image = PublicMediaUrl::resolve($row->primary_image ?? null);

                return $row;
            });

            return response()->json([
                'message' => 'Products fetched successfully',
                'products' => $products,
            ], 200);
        } catch (Exception $e) {
            Log::error('Error fetching products (admin): '.$e->getMessage());

            return response()->json(['error' => 'Error fetching products'], 500);
        }
    }

    public function getProduct(int $id)
    {
        try {
            $product = DB::table('products as p')
                ->join('categories as c', 'p.category_id', '=', 'c.id')
                ->leftJoin('brands as b', 'p.brand_id', '=', 'b.id')
                ->whereNull('p.deleted_at')
                ->where('p.id', $id)
                ->select(
                    'p.*',
                    'c.name as category_name',
                    'b.name as brand_name'
                )
                ->first();

            if (! $product) {
                return response()->json(['error' => 'Product not found'], 404);
            }

            $images = DB::table('product_images')
                ->where('product_id', $id)
                ->whereNull('deleted_at')
                ->orderBy('sort_order')
                ->get()
                ->map(fn ($img) => $this->mapProductImageRow($img));

            $attributeValues = DB::table('product_attribute_values')
                ->where('product_id', $id)
                ->get(['product_attribute_id', 'value']);

            return response()->json([
                'message' => 'Product fetched successfully',
                'product' => $product,
                'images' => $images,
                'attribute_values' => $attributeValues,
                'source' => DB::table('product_sources')->where('product_id', $id)->first(['provider_code', 'external_id', 'sku', 'option_name', 'cost_usd', 'quote_quantity', 'quote_country', 'quote_route', 'quote_usd', 'created_at']),
            ], 200);
        } catch (Exception $e) {
            Log::error('Error fetching product (admin): '.$e->getMessage());

            return response()->json(['error' => 'Error fetching product'], 500);
        }
    }

    public function addProduct(Request $request)
    {
        try {
            $data = $request->validate([
                'category_id' => 'required|integer|exists:categories,id',
                'brand_id' => 'nullable|integer|exists:brands,id',
                'name' => 'required|string|max:191',
                'slug' => 'nullable|string|max:191',
                'description' => 'nullable|string',
                'price' => 'required|numeric|min:0',
                'currency_code' => 'required|string|max:12',
                'original_price' => 'nullable|numeric|min:0',
                'original_price_currency' => 'nullable|string|max:12',
                'stock_quantity' => 'nullable|integer|min:0',
                'minimum_order_quantity' => 'nullable|integer|min:1|max:999999999',
                'status' => 'nullable|string|max:32',
                'sort_order' => 'nullable|integer|min:0',
            ]);

            $currencyCode = strtoupper($data['currency_code']);
            if (! MoneyConverter::isKnownCurrency($currencyCode)) {
                throw ValidationException::withMessages([
                    'currency_code' => ['Unknown or inactive currency code'],
                ]);
            }

            $originalCurrency = null;
            if (! empty($data['original_price'])) {
                $originalCurrency = strtoupper($data['original_price_currency'] ?? $currencyCode);
                if (! MoneyConverter::isKnownCurrency($originalCurrency)) {
                    throw ValidationException::withMessages([
                        'original_price_currency' => ['Unknown or inactive currency code'],
                    ]);
                }
            }

            $slug = UniqueSlug::make('products', $data['slug'] ?? $data['name']);

            $product = Product::create([
                'category_id' => $data['category_id'],
                'brand_id' => $data['brand_id'] ?? null,
                'name' => $data['name'],
                'slug' => $slug,
                'description' => $data['description'] ?? null,
                'price' => $data['price'],
                'currency_code' => $currencyCode,
                'original_price' => $data['original_price'] ?? null,
                'original_price_currency' => $originalCurrency,
                'stock_quantity' => $data['stock_quantity'] ?? 0,
                'minimum_order_quantity' => $data['minimum_order_quantity'] ?? null,
                'status' => $data['status'] ?? 'draft',
                'sort_order' => $data['sort_order'] ?? 0,
            ]);

            return response()->json([
                'message' => 'Product created successfully',
                'product' => $product,
            ], 201);
        } catch (ValidationException $e) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (Exception $e) {
            Log::error('Error creating product: '.$e->getMessage());

            return response()->json(['error' => 'Error creating product'], 500);
        }
    }

    public function updateProduct(Request $request, int $id)
    {
        try {
            $product = Product::find($id);
            if (! $product) {
                return response()->json(['error' => 'Product not found'], 404);
            }

            $data = $request->validate([
                'category_id' => 'sometimes|integer|exists:categories,id',
                'brand_id' => 'nullable|integer|exists:brands,id',
                'name' => 'sometimes|string|max:191',
                'slug' => 'nullable|string|max:191',
                'description' => 'nullable|string',
                'price' => 'sometimes|numeric|min:0',
                'currency_code' => 'sometimes|string|max:12',
                'original_price' => 'nullable|numeric|min:0',
                'original_price_currency' => 'nullable|string|max:12',
                'stock_quantity' => 'nullable|integer|min:0',
                'minimum_order_quantity' => 'nullable|integer|min:1|max:999999999',
                'status' => 'nullable|string|max:32',
                'sort_order' => 'nullable|integer|min:0',
            ]);

            if (isset($data['currency_code'])) {
                $data['currency_code'] = strtoupper($data['currency_code']);
                if (! MoneyConverter::isKnownCurrency($data['currency_code'])) {
                    throw ValidationException::withMessages([
                        'currency_code' => ['Unknown or inactive currency code'],
                    ]);
                }
            }

            if (array_key_exists('original_price_currency', $data) && $data['original_price_currency'] !== null) {
                $data['original_price_currency'] = strtoupper($data['original_price_currency']);
                if (! MoneyConverter::isKnownCurrency($data['original_price_currency'])) {
                    throw ValidationException::withMessages([
                        'original_price_currency' => ['Unknown or inactive currency code'],
                    ]);
                }
            }

            if (isset($data['name']) && empty($data['slug'])) {
                $data['slug'] = $data['name'];
            }

            if (! empty($data['slug'])) {
                $data['slug'] = UniqueSlug::make('products', $data['slug'], $id);
            }

            $product->fill($data);
            $product->save();

            return response()->json(['message' => 'Product updated successfully'], 200);
        } catch (ValidationException $e) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (Exception $e) {
            Log::error('Error updating product: '.$e->getMessage());

            return response()->json(['error' => 'Error updating product'], 500);
        }
    }

    public function deleteProduct(int $id)
    {
        try {
            $product = Product::find($id);
            if (! $product) {
                return response()->json(['error' => 'Product not found'], 404);
            }

            $product->delete();

            return response()->json(['message' => 'Product deleted successfully'], 200);
        } catch (Exception $e) {
            Log::error('Error deleting product: '.$e->getMessage());

            return response()->json(['error' => 'Error deleting product'], 500);
        }
    }

    public function deleteProductsBatch(Request $request)
    {
        $data = $request->validate([
            'product_ids' => 'required|array|list|max:500',
            'product_ids.*' => 'required|integer|min:1|distinct',
        ]);

        $deleted = Product::query()->whereKey($data['product_ids'])->delete();

        return response()->json([
            'deleted_count' => $deleted,
            'unavailable_count' => count($data['product_ids']) - $deleted,
        ]);
    }

    private function mapProductImageRow(object $img): object
    {
        $img->url = PublicMediaUrl::resolve($img->image_url ?: $img->path);
        $img->image_url = $img->url;
        $img->source = ProductImageSource::type($img->path ?? null);

        return $img;
    }

    /**
     * @param  LengthAwarePaginator|Collection  $products
     */
    private function attachGalleryImagesToCollection($products): void
    {
        $collection = method_exists($products, 'getCollection')
            ? $products->getCollection()
            : collect($products);

        $ids = $collection->pluck('id')->map(fn ($id) => (int) $id)->filter()->values()->all();
        if ($ids === []) {
            return;
        }

        $grouped = DB::table('product_images')
            ->whereIn('product_id', $ids)
            ->whereNull('deleted_at')
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get()
            ->groupBy('product_id');

        $collection->transform(function ($row) use ($grouped) {
            $row->primary_image = PublicMediaUrl::resolve($row->primary_image ?? null);
            $row->images = ($grouped[(int) $row->id] ?? collect())
                ->map(fn ($img) => $this->mapProductImageRow($img))
                ->values()
                ->all();

            return $this->enrichProductPricing($row);
        });
    }

    private function enrichProductPricing(object $row): object
    {
        $row->minimum_order_quantity = MinimumOrderQuantity::forProduct($row);
        $currency = $row->currency_code ?? 'TZS';
        $row->price_tzs = MoneyConverter::toTzs((float) ($row->price ?? 0), $currency);

        if (! empty($row->original_price)) {
            $origCurrency = $row->original_price_currency ?? $currency;
            $row->original_price_tzs = MoneyConverter::toTzs((float) $row->original_price, $origCurrency);
            $row->compare_at_price_tzs = $row->original_price_tzs;
        } else {
            $row->original_price_tzs = null;
            $row->compare_at_price_tzs = null;
        }

        if (isset($row->stock_quantity)) {
            $row->stock_quantity = (int) $row->stock_quantity;
        }

        return $row;
    }
}
