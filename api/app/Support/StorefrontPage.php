<?php

namespace App\Support;

use App\Http\Controllers\BrandController;
use App\Http\Controllers\CategoryController;
use App\Http\Controllers\ProductController;
use App\Http\Controllers\ShippingAgentController;
use App\Http\Controllers\StorefrontBannerController;
use App\Http\Controllers\StorefrontStoreController;
use App\Models\ShippingAgent;
use App\Models\StoreSetting;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/**
 * What the shop sends with the first page: title, description and text for search engines and shared links, and the
 * answers the page would otherwise ask for one by one (`data`, keyed like web/src/api/pageData.js).
 * The shop's own page.php puts this into index.html and keeps it for ten minutes.
 */
class StorefrontPage
{
    /** As HomePage.jsx: rows on the home page, and products in each. */
    private const ROWS = 6;

    private const IN_ROW = 4;

    /** As ProductsPage.jsx. */
    private const PER_PAGE = 20;

    private array $data = [];

    private StoreSetting $store;

    /** @return array{status: int, location?: string, head?: string, body?: string, data?: array} */
    public function for(string $path, int $page = 1): array
    {
        $this->store = StoreSetting::current();
        [$section, $slug] = array_pad(explode('/', trim($path, '/'), 2), 2, null);

        $found = match (true) {
            $section === '' => $this->home(),
            $section === 'products' && $slug !== null => $this->product($slug),
            $section === 'products' => $this->listing('All products', '/products', [], $page),
            $section === 'categories' && $slug !== null => $this->group('categories', 'category', $slug, $page),
            $section === 'categories' => $this->categories(),
            $section === 'brands' && $slug !== null => $this->group('brands', 'brand', $slug, $page),
            $section === 'brands' => $this->brands(),
            $section === 'help' && $slug === null => $this->help(),
            $section === 'returns' && $slug === null && filled($this->store->returns_policy) => $this->returns(),
            $section === 'shipping-agents' && $slug === null && ShippingAgent::where('is_active', true)->where('is_public', true)->exists() => $this->agents(),
            $section === 'terms' && $slug === null && filled($this->store->terms_of_service) => $this->terms(),
            $section === 'privacy-policy' && $slug === null => $this->privacy(),
            default => null,
        };
        if (! $found) {
            return ['status' => 404];
        }
        if (isset($found['location'])) {
            return ['status' => 301, 'location' => $found['location']];
        }

        $this->ask(StorefrontStoreController::class, 'getStoreThemePublic');
        foreach (['popup', 'footer'] as $placement) {
            $this->ask(StorefrontBannerController::class, 'getBannersPublic', ['placement' => $placement]);
        }
        $found += ['image' => null, 'schema' => [], 'type' => 'website', 'noindex' => false];
        // Written here: in a template Blade would take the word @context for one of its own.
        $found['schema'] = $found['schema'] ? json_encode(['@context' => 'https://schema.org', '@graph' => $found['schema']], JSON_HEX_TAG | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE) : null;
        $found['url'] = self::url($found['path']);
        $found['store'] = $this->store;
        $found['logo'] = PublicMediaUrl::resolve($this->store->logo_url) ?: '/icon03.png';

        return [
            'status' => 200,
            'head' => view('storefront.head', $found)->render(),
            'body' => view('storefront.body', $found + ['products' => collect(), 'groups' => collect(), 'text' => null, 'crumbs' => []])->render(),
            'data' => $this->data,
        ];
    }

    public static function url(string $path): string
    {
        return rtrim((string) config('app.storefront_url'), '/').$path;
    }

    /** Every page worth finding: [address, last change]. */
    public static function all(): array
    {
        $products = DB::table('products as p')->join('categories as c', 'p.category_id', '=', 'c.id')->leftJoin('brands as b', 'p.brand_id', '=', 'b.id')
            ->whereNull('p.deleted_at')->where('p.status', 'active')->whereNull('c.deleted_at')->where('c.is_active', true)
            ->where(fn ($q) => $q->whereNull('p.brand_id')->orWhereNull('b.deleted_at'))
            ->orderBy('p.id')->get(['p.slug', 'p.updated_at', 'c.slug as category', 'c.parent_id', 'b.slug as brand']);
        $parents = DB::table('categories')->whereIn('id', $products->pluck('parent_id')->filter()->unique())->whereNull('deleted_at')->where('is_active', true)->pluck('slug', 'id');
        $newest = fn (Collection $rows) => $rows->max('updated_at');

        $pages = [['/', $newest($products)], ['/products', $newest($products)], ['/categories', $newest($products)]];
        $inCategory = $products->groupBy('category');
        foreach ($parents as $id => $slug) {
            $inCategory[$slug] = ($inCategory[$slug] ?? collect())->concat($products->where('parent_id', $id));
        }
        foreach ($inCategory->sortKeys() as $slug => $rows) {
            $pages[] = ["/categories/{$slug}", $newest($rows)];
        }
        foreach ($products->whereNotNull('brand')->groupBy('brand')->sortKeys() as $slug => $rows) {
            $pages[] = ["/brands/{$slug}", $newest($rows)];
        }
        foreach ($products as $product) {
            $pages[] = ["/products/{$product->slug}", $product->updated_at];
        }
        $pages[] = ['/help', null];
        if (filled(StoreSetting::current()->returns_policy)) {
            $pages[] = ['/returns', StoreSetting::current()->returns_policy_updated_at];
        }
        if (filled(StoreSetting::current()->terms_of_service)) {
            $pages[] = ['/terms', StoreSetting::current()->terms_updated_at];
        }
        if (StoreSetting::privacyPolicyVersion() > 0) {
            $pages[] = ['/privacy-policy', StoreSetting::current()->privacy_policy_updated_at];
        }

        return array_map(fn ($page) => [self::url($page[0]), $page[1] ? Carbon::parse($page[1])->toAtomString() : null], $pages);
    }

    private function home(): array
    {
        $banners = $this->ask(StorefrontBannerController::class, 'getBannersPublic', ['placement' => 'home_hero'])->banners ?? [];
        $all = $this->allCategories();
        $main = $all->filter(fn ($c) => ! $all->contains('id', $c->parent_id))
            ->sortBy([['sort_order', 'asc'], ['product_count', 'desc']])->take(self::ROWS)->values();
        $products = collect();
        foreach ($main as $category) {
            $products = $products->concat($this->ask(ProductController::class, 'getProductsPublic', ['category_id' => $category->id, 'per_page' => self::IN_ROW])->products->data ?? []);
        }
        $banner = $banners[0] ?? null;

        return [
            'path' => '/',
            // The shop as a whole, not this week's banner. The same words as HomePage.jsx.
            'title' => $this->title(rtrim(explode('. ', (string) $this->store->welcome_message)[0], '.')),
            'heading' => $banner->title ?? $this->store->store_name,
            'description' => self::sentence($this->store->welcome_message, $banner->subtitle ?? null),
            'text' => $banner->subtitle ?? $this->store->welcome_message,
            'image' => PublicMediaUrl::resolve($banner->image_url ?? null),
            'products' => $products->unique('id'),
            'groups' => $main->map(fn ($c) => ['/categories/'.$c->slug, $c->name]),
            'schema' => [
                ['@type' => 'Organization', 'name' => $this->store->store_name, 'url' => self::url('/'), 'logo' => PublicMediaUrl::resolve($this->store->logo_url) ?: self::url('/icon03.png')]
                + ['contactPoint' => ['@type' => 'ContactPoint', 'contactType' => 'customer service', 'url' => self::url('/help')]],
                ['@type' => 'WebSite', 'name' => $this->store->store_name, 'url' => self::url('/')],
            ],
        ];
    }

    private function product(string $slug): ?array
    {
        $answer = $this->ask(ProductController::class, 'getProductPublic', [], $slug);
        $product = $answer->product ?? null;
        if (! $product) {
            return null;
        }
        if ($product->slug !== $slug) {
            return ['location' => self::url('/products/'.$product->slug)];
        }
        $this->ask(ProductController::class, 'getProductReviewsPublic', [], $slug, 'getProductReviews');
        $this->allCategories();

        return self::ofProduct($product, collect($answer->images), $this->store->store_name);
    }

    /** Everything a product page says about itself. The website asks for the same words when a customer moves to it (`about`). */
    private static function ofProduct(object $product, Collection $images, string $store): array
    {
        $minimum = (int) $product->minimum_order_quantity;
        $colors = $images->pluck('color')->filter()->unique()->values();
        $photos = $images->pluck('image_url')->filter()->unique()->values();
        $crumbs = [['/', $store], ['/categories/'.$product->category_slug, $product->category_name], ['/products/'.$product->slug, $product->name]];
        $offer = [
            '@type' => 'Offer', 'url' => self::url('/products/'.$product->slug),
            'price' => self::amount($product), 'priceCurrency' => $product->currency_code,
            'availability' => 'https://schema.org/'.($product->stock_quantity >= max(1, $minimum) ? 'InStock' : 'OutOfStock'),
            'itemCondition' => 'https://schema.org/NewCondition',
            'seller' => ['@type' => 'Organization', 'name' => $store],
        ];
        // The price is for one piece, but one piece alone cannot be ordered.
        if ($minimum > 1) {
            $offer['eligibleQuantity'] = ['@type' => 'QuantitativeValue', 'minValue' => $minimum, 'unitCode' => 'C62'];
        }
        $facts = self::price($product).' each'.($minimum > 1 ? ", from {$minimum} pieces" : '').'.'.($colors->isNotEmpty() ? ' Colours: '.$colors->implode(', ').'.' : '');

        return [
            'path' => '/products/'.$product->slug,
            'type' => 'product',
            'title' => "{$product->name} | {$store}",
            'heading' => $product->name,
            'description' => self::sentence($facts, $product->description),
            'text' => self::sentence($facts, $product->description, 2000),
            'image' => $photos[0] ?? null,
            'crumbs' => array_slice($crumbs, 0, 2),
            'schema' => [
                array_filter(['@type' => 'Product', 'name' => $product->name, 'description' => trim((string) $product->description) ?: $facts, 'image' => $photos->take(6)->all(), 'sku' => $product->sku ?: null,
                    'brand' => $product->brand_name ? ['@type' => 'Brand', 'name' => $product->brand_name] : null, 'category' => $product->category_name, 'color' => $colors->implode(', ') ?: null]) + ['offers' => $offer],
                self::crumbList($crumbs),
            ],
        ];
    }

    /** @return array{description: string, image: ?string, schema: list<array>} for a customer who came here from another page of the shop */
    public static function about(object $product, Collection $images): array
    {
        $page = self::ofProduct($product, $images, StoreSetting::current()->store_name);

        return ['description' => $page['description'], 'image' => self::photo($page['image'], 1000), 'schema' => $page['schema']];
    }

    /** A category or a brand. */
    private function group(string $table, string $filter, string $slug, int $page): ?array
    {
        $row = DB::table($table)->whereNull('deleted_at')->where('is_active', true)->where(ctype_digit($slug) ? 'id' : 'slug', $slug)->first();
        if (! $row) {
            return null;
        }
        if ($row->slug !== $slug) {
            return ['location' => self::url("/{$table}/{$row->slug}")];
        }

        return $this->listing($row->name, "/{$table}/{$slug}", [$filter => $slug], $page);
    }

    private function listing(string $name, string $path, array $filter, int $page): ?array
    {
        $this->allCategories();
        $this->ask(BrandController::class, 'getBrandsPublic', ['per_page' => 100]);
        $this->ask(StorefrontBannerController::class, 'getBannersPublic', ['placement' => 'sidebar']);
        $list = $this->ask(ProductController::class, 'getProductsPublic', $filter + ['page' => $page, 'per_page' => self::PER_PAGE])->products ?? null;
        // A page past the end has nothing on it.
        if (! $list || ($page > 1 && $list->data === [])) {
            return null;
        }
        $products = collect($list->data);
        $path .= $page > 1 ? "?page={$page}" : '';
        $cheapest = $products->sortBy('price_tzs')->first();
        $crumbs = [['/', $this->store->store_name], [$path, $name]];

        return [
            'path' => $path,
            'title' => $this->title($name.($page > 1 ? ", page {$page}" : '')),
            'heading' => $name,
            'description' => $cheapest
                ? self::sentence("{$name}: {$list->total} ".($list->total === 1 ? 'design' : 'designs').($page === 1 && $list->last_page === 1 ? ' from '.self::price($cheapest).' each' : '').'.', $this->store->welcome_message)
                : self::sentence($name.'.', $this->store->welcome_message),
            'products' => $products,
            'crumbs' => [$crumbs[0]],
            'groups' => collect([
                $page > 1 ? [preg_replace('/\?page=.*/', '', $path).($page > 2 ? '?page='.($page - 1) : ''), 'Previous page'] : null,
                $page < $list->last_page ? [preg_replace('/\?page=.*/', '', $path).'?page='.($page + 1), 'Next page'] : null,
            ])->filter()->values(),
            'image' => $cheapest->primary_image ?? null,
            // An empty group is not worth finding until something is on sale in it.
            'noindex' => $products->isEmpty(),
            'schema' => [self::crumbList($crumbs)],
        ];
    }

    private function categories(): array
    {
        $this->ask(StorefrontBannerController::class, 'getBannersPublic', ['placement' => 'category_banner']);
        $all = $this->allCategories();

        return ['path' => '/categories', 'title' => $this->title('Categories'), 'heading' => 'Categories',
            'description' => self::sentence($all->pluck('name')->implode(', ').'.', $this->store->welcome_message),
            'groups' => $all->map(fn ($c) => ['/categories/'.$c->slug, $c->name]), 'noindex' => $all->isEmpty()];
    }

    private function brands(): array
    {
        $this->allCategories();
        $brands = collect($this->ask(BrandController::class, 'getBrandsPublic', ['per_page' => 100])->brands->data ?? []);

        return ['path' => '/brands', 'title' => $this->title('Brands'), 'heading' => 'Shop by brand',
            'description' => self::sentence($brands->pluck('name')->implode(', '), $this->store->welcome_message),
            'groups' => $brands->map(fn ($b) => ['/brands/'.$b->slug, $b->name]), 'noindex' => $brands->isEmpty()];
    }

    private function help(): array
    {
        $this->allCategories();

        return ['path' => '/help', 'title' => $this->title('Help'), 'heading' => 'Help',
            'description' => "How ordering, bank payment and shipping work at {$this->store->store_name}, and how to write to us.", 'text' => 'How ordering, payment and shipping work.'];
    }

    private function returns(): array
    {
        $this->allCategories();
        $this->ask(StorefrontStoreController::class, 'getReturnsPolicyPublic');

        return ['path' => '/returns', 'title' => $this->title('Returns and refunds'), 'heading' => 'Returns and refunds',
            'description' => "What {$this->store->store_name} accepts back, and how you get your money back.", 'text' => $this->store->returns_policy];
    }

    private function agents(): array
    {
        $this->allCategories();
        $names = collect($this->ask(ShippingAgentController::class, 'publicList', [], null, 'getShippingAgentsPublic')->agents ?? [])->pluck('name')->implode(', ');

        return ['path' => '/shipping-agents', 'title' => $this->title('Shipping agents'), 'heading' => 'Shipping agents',
            'description' => "Companies that ship orders for {$this->store->store_name}: {$names}.", 'text' => $names];
    }

    private function terms(): array
    {
        $this->allCategories();
        $this->ask(StorefrontStoreController::class, 'getTermsPublic');

        return ['path' => '/terms', 'title' => $this->title('Terms of service'), 'heading' => 'Terms of service',
            'description' => "The rules for buying at {$this->store->store_name}: orders, payment, shipping, returns.", 'text' => $this->store->terms_of_service];
    }

    private function privacy(): array
    {
        $this->allCategories();
        $this->ask(StorefrontStoreController::class, 'getPrivacyPolicyPublic');

        return ['path' => '/privacy-policy', 'title' => $this->title('Privacy policy'), 'heading' => 'Privacy policy',
            'description' => "How {$this->store->store_name} uses and protects your personal data.", 'text' => $this->store->privacy_policy,
            'noindex' => StoreSetting::privacyPolicyVersion() === 0];
    }

    private function allCategories(): Collection
    {
        return collect($this->ask(CategoryController::class, 'getCategoriesPublic', ['per_page' => 100])->categories->data ?? []);
    }

    /** The same answer the website would get, kept for it under the address it asks for. */
    private function ask(string $controller, string $method, array $query = [], ?string $of = null, ?string $address = null): ?object
    {
        ksort($query);
        $key = '/api/v1/'.($address ?? $method).($of === null ? '' : '/'.$of).($query === [] ? '' : '?'.implode('&', array_map(fn ($k, $v) => "{$k}={$v}", array_keys($query), $query)));
        if (! isset($this->data[$key])) {
            $request = Request::create('/', 'GET', $query);
            $answer = match (true) {
                $of !== null => app($controller)->$method($of),
                (new \ReflectionMethod($controller, $method))->getNumberOfParameters() > 0 => app($controller)->$method($request),
                default => app($controller)->$method(),
            };
            if ($answer->getStatusCode() !== 200) {
                return null;
            }
            $this->data[$key] = json_decode($answer->getContent());
        }

        return $this->data[$key];
    }

    private function title(?string $of): string
    {
        $store = $this->store->store_name;

        return $of && $of !== $store ? "{$of} | {$store}" : $store;
    }

    private static function sentence(?string $first, ?string $then, int $limit = 160): string
    {
        $text = collect([$first, $then])->map(fn ($part) => trim((string) preg_replace('/\s+/', ' ', strip_tags((string) $part))))->filter()->implode(' ');

        return Str::limit($text, $limit - 1, '…');
    }

    private static function amount(object $product): string
    {
        return number_format((float) $product->price, $product->currency_code === 'TZS' ? 0 : 2, '.', '');
    }

    public static function price(object $product): string
    {
        return ($product->currency_code ?: 'TZS').' '.number_format((float) $product->price, $product->currency_code === 'TZS' ? 0 : 2);
    }

    /** A smaller copy of our own photos; photos of other websites stay as they are. */
    public static function photo(?string $url, int $width): ?string
    {
        return $url && str_contains($url, '/api/v1/media/') ? $url.'?w='.$width : $url;
    }

    private static function crumbList(array $crumbs): array
    {
        return ['@type' => 'BreadcrumbList', 'itemListElement' => array_map(fn ($crumb, $i) => ['@type' => 'ListItem', 'position' => $i + 1, 'name' => $crumb[1], 'item' => self::url($crumb[0])], $crumbs, array_keys($crumbs))];
    }
}
