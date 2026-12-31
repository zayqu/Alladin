<?php

namespace App\Http\Controllers;

use App\Models\Product;
use App\Models\ProductImage;
use App\Services\CjDropshipping;
use App\Services\RemoteImageService;
use App\Support\MoneyConverter;
use App\Support\SourcingProviderCredentials;
use App\Support\UniqueSlug;
use DomainException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Admin, Sourcing, Find products: search CJdropshipping, see the real cost with shipping, and copy a
 * product into the shop as a draft with the owner's own price. Nothing is published or ordered.
 */
class AdminSourcingProductController extends Controller
{
    private const PROVIDER = 'cjdropshipping';

    private const ID = ['required', 'string', 'max:64', 'regex:/^[A-Za-z0-9-]+$/'];

    private const PHOTOS = 6;

    public function searchSourcingProducts(Request $request)
    {
        $data = $request->validate(['words' => 'required|string|min:2|max:100', 'page' => 'nullable|integer|min:1|max:300']);

        return $this->ask(function (CjDropshipping $cj) use ($data) {
            $found = $cj->search($data['words'], (int) ($data['page'] ?? 1));
            $added = $this->sources()->whereIn('s.external_id', array_column($found['items'], 'id'))->pluck('s.product_id', 's.external_id');
            foreach ($found['items'] as &$item) {
                $item['product_id'] = $added[$item['id']] ?? null;
            }

            return $found;
        });
    }

    public function getSourcingProduct(Request $request)
    {
        $data = $request->validate(['id' => self::ID]);

        return $this->ask(fn (CjDropshipping $cj) => [
            'product' => $cj->product($data['id']) + ['product_id' => $this->sources()->where('s.external_id', $data['id'])->value('s.product_id')],
        ]);
    }

    public function getSourcingShipping(Request $request)
    {
        $data = $request->validate(['option' => self::ID, 'quantity' => 'required|integer|min:1|max:10000', 'country' => 'required|string|size:2|alpha']);

        return $this->ask(fn (CjDropshipping $cj) => ['routes' => $cj->shipping($data['option'], (int) $data['quantity'], strtoupper($data['country']))]);
    }

    public function addSourcingProduct(Request $request, RemoteImageService $photos)
    {
        $data = $request->validate([
            'id' => self::ID,
            'option' => self::ID,
            'name' => 'required|string|max:191',
            'description' => 'nullable|string|max:10000',
            'category_id' => 'required|integer|exists:categories,id,deleted_at,NULL',
            'price' => 'required|numeric|gt:0|max:9999999999',
            'currency_code' => 'required|string|max:12',
            'minimum_order_quantity' => 'required|integer|min:1|max:999999999',
            'stock_quantity' => 'required|integer|min:0|max:999999999',
            'quote' => 'nullable|array:quantity,country,route,price_usd',
            'quote.quantity' => 'required_with:quote|integer|min:1|max:10000',
            'quote.country' => 'required_with:quote|string|size:2|alpha',
            'quote.route' => 'required_with:quote|string|max:191',
            'quote.price_usd' => 'required_with:quote|numeric|gt:0|max:9999999',
        ]);
        $currency = strtoupper($data['currency_code']);
        if (! MoneyConverter::isKnownCurrency($currency)) {
            throw ValidationException::withMessages(['currency_code' => ['Unknown or inactive currency code']]);
        }

        return $this->ask(function (CjDropshipping $cj) use ($data, $currency, $photos) {
            $source = $cj->product($data['id']);
            $option = collect($source['options'])->firstWhere('id', $data['option']) ?? throw new DomainException('CJ no longer has this option. Open the product again.');

            $id = DB::transaction(function () use ($data, $currency, $option) {
                // The provider's row is locked, so pressing the button twice cannot add it twice.
                DB::table('sourcing_providers')->where('provider_code', self::PROVIDER)->lockForUpdate()->first();
                if ($this->sources()->where('s.external_id', $data['id'])->exists()) {
                    throw new DomainException('This product is already in the shop.');
                }
                $product = Product::create([
                    'category_id' => $data['category_id'],
                    'name' => $data['name'],
                    'slug' => UniqueSlug::make('products', $data['name']),
                    'description' => $data['description'] ?? null,
                    'price' => $data['price'],
                    'currency_code' => $currency,
                    'stock_quantity' => $data['stock_quantity'],
                    'minimum_order_quantity' => $data['minimum_order_quantity'],
                    'status' => 'draft',
                    'sort_order' => 0,
                ]);
                DB::table('product_sources')->insert([
                    'product_id' => $product->id, 'provider_code' => self::PROVIDER, 'external_id' => $data['id'],
                    'sku' => $option['sku'], 'option_name' => mb_substr($option['name'], 0, 191), 'cost_usd' => $option['price_usd'],
                    'quote_quantity' => $data['quote']['quantity'] ?? null, 'quote_country' => isset($data['quote']) ? strtoupper($data['quote']['country']) : null,
                    'quote_route' => $data['quote']['route'] ?? null, 'quote_usd' => $data['quote']['price_usd'] ?? null,
                    'created_at' => now(), 'updated_at' => now(),
                ]);

                return $product->id;
            });

            return ['product_id' => $id, 'photos' => $this->copyPhotos($photos, $id, self::photosOf($option, $source))];
        }, 201);
    }

    /** The photo of the chosen option first. Photos that belong to other options would promise the wrong colour. */
    private static function photosOf(array $option, array $source): array
    {
        $others = array_diff(array_column($source['options'], 'image'), [$option['image'], null]);

        return array_values(array_unique(array_filter([$option['image'], ...array_diff($source['images'], $others)])));
    }

    /** Our own copies, so the shop keeps its photos when CJ removes theirs. A photo that fails is left out. */
    private function copyPhotos(RemoteImageService $photos, int $productId, array $urls): int
    {
        set_time_limit(240);
        $saved = 0;
        foreach (array_slice($urls, 0, self::PHOTOS) as $url) {
            $file = $photos->downloadCompressAndStore($url, 'products');
            if ($file) {
                ProductImage::create(['product_id' => $productId, 'path' => $file['path'], 'image_url' => $file['url'], 'sort_order' => $saved, 'is_primary' => $saved === 0]);
                $saved++;
            }
        }

        return $saved;
    }

    /** Products from CJ that are still in the shop. */
    private function sources()
    {
        return DB::table('product_sources as s')->join('products as p', 'p.id', '=', 's.product_id')->whereNull('p.deleted_at')->where('s.provider_code', self::PROVIDER);
    }

    private function ask(callable $question, int $status = 200)
    {
        $row = DB::table('sourcing_providers')->where('provider_code', self::PROVIDER)->whereNull('deleted_at')->first();
        $key = SourcingProviderCredentials::read($row?->credentials)['api_key'] ?? null;
        if (! $key) {
            return response()->json(['error' => 'Add CJdropshipping with its API key first, in Sourcing, Providers.'], 422);
        }

        try {
            return response()->json($question(new CjDropshipping($key)), $status);
        } catch (DomainException $e) {
            return response()->json(['error' => $e->getMessage()], 422);
        }
    }
}
