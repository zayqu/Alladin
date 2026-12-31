<?php

namespace Tests\Feature;

use App\Models\Product;
use App\Models\StoreSetting;
use App\Models\User;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class StorefrontPageTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        config(['app.storefront_url' => 'https://shop.test']);
        DB::table('categories')->insert([
            ['id' => 1, 'name' => 'Chairs', 'slug' => 'chairs', 'is_active' => true],
            ['id' => 2, 'name' => 'Tables', 'slug' => 'tables', 'is_active' => true],
        ]);
        foreach (range(1, 21) as $n) {
            Product::create(['category_id' => 1, 'name' => "Chair {$n}", 'slug' => "chair-{$n}", 'description' => $n === 1 ? 'Gold </script><script>alert(1)</script> frame' : null, 'price' => 22.77, 'currency_code' => 'USD', 'stock_quantity' => 100, 'minimum_order_quantity' => 10, 'status' => 'active']);
        }
        Product::create(['category_id' => 2, 'name' => 'Draft table', 'slug' => 'draft-table', 'price' => 5, 'currency_code' => 'USD', 'status' => 'draft']);
        DB::table('product_images')->insert(['product_id' => 1, 'path' => 'products/a.jpg', 'color' => 'Gold', 'is_primary' => true]);
    }

    private function page(string $path, int $page = 1): array
    {
        return $this->getJson('/api/v1/storefront/page?'.http_build_query(['path' => $path, 'page' => $page]))->assertOk()->json();
    }

    private function schema(array $page, string $type): array
    {
        preg_match('~ld\+json">(.*?)</script>~s', $page['head'], $m);

        $data = json_decode($m[1], true);
        $this->assertSame(['@context', '@graph'], array_keys($data));

        return collect($data['@graph'])->firstWhere('@type', $type);
    }

    public function test_a_product_page_names_itself_and_its_real_offer(): void
    {
        $page = $this->page('/products/chair-1');
        $this->assertStringContainsString('<title>Chair 1 | Alladin</title>', $page['head']);
        $this->assertStringContainsString('<link rel="canonical" href="https://shop.test/products/chair-1">', $page['head']);
        $this->assertStringContainsString('USD 22.77 each, from 10 pieces. Colours: Gold.', $page['head']);
        $this->assertStringContainsString('<h1 class="store-page-title mb-4">Chair 1</h1>', $page['body']);
        $this->assertStringNotContainsString('<script>alert', $page['head'].$page['body']);

        $offer = $this->schema($page, 'Product')['offers'];
        $this->assertSame(['22.77', 'USD', 'https://schema.org/InStock', 10], [$offer['price'], $offer['priceCurrency'], $offer['availability'], $offer['eligibleQuantity']['minValue']]);
        $this->assertSame('https://shop.test/categories/chairs', $this->schema($page, 'BreadcrumbList')['itemListElement'][1]['item']);

        // A customer who comes from another page gets the very same words.
        $about = $this->getJson('/api/v1/getProductPublic/chair-1')->json('about');
        $this->assertEquals($this->schema($page, 'Product'), $about['schema'][0]);
        $this->assertStringContainsString('content="'.e($about['description']).'"', $page['head']);

        // The website finds exactly the answer it would have asked for.
        $this->assertEquals($this->getJson('/api/v1/getProductPublic/chair-1')->json('product.name'), $page['data']['/api/v1/getProductPublic/chair-1']['product']['name']);
        $this->assertArrayHasKey('/api/v1/getProductReviews/chair-1', $page['data']);
        $this->assertArrayHasKey('/api/v1/getCategoriesPublic?per_page=100', $page['data']);
    }

    public function test_a_thousand_reviews_do_not_make_the_product_page_heavier(): void
    {
        $this->seed(RoleSeeder::class);
        $product = DB::table('products')->where('slug', 'chair-1')->value('id');
        $user = User::factory()->create(['name' => 'Asha'])->id;
        $rows = array_map(fn ($i) => ['product_id' => $product, 'user_id' => $user, 'rating' => $i % 2 ? 5 : 4, 'title' => "R{$i}", 'is_approved' => $i > 0, 'created_at' => now()->subMinutes(1001 - $i)], range(0, 1000));
        foreach (array_chunk($rows, 100) as $part) {
            DB::table('product_reviews')->insert($part);
        }

        $reviews = $this->page('/products/chair-1', 2)['data']['/api/v1/getProductReviews/chair-1'];
        $this->assertSame([10, 1000, 4.5, 'R1000'], [count($reviews['reviews']), $reviews['total'], $reviews['average'], $reviews['reviews'][0]['title']]);
        $this->getJson('/api/v1/getProductReviews/chair-1?page=2')->assertOk()->assertJsonPath('reviews.0.title', 'R990')->assertJsonPath('reviews.0.customer_name', 'Asha')->assertJsonMissingPath('reviews.0.user_id');
        $this->getJson('/api/v1/getProductReviews/chair-1?page=101')->assertOk()->assertJsonCount(0, 'reviews');
    }

    public function test_lists_have_pages_and_empty_or_missing_ones_are_not_offered(): void
    {
        $first = $this->page('/categories/chairs');
        $this->assertStringContainsString('<title>Chairs | Alladin</title>', $first['head']);
        $this->assertStringContainsString('href="/categories/chairs?page=2"', $first['body']);
        $this->assertCount(20, $first['data']['/api/v1/getProductsPublic?category=chairs&page=1&per_page=20']['products']['data']);
        $second = $this->page('/categories/chairs', 2);
        $this->assertStringContainsString('href="https://shop.test/categories/chairs?page=2"', $second['head']);
        $this->assertStringContainsString('Chairs, page 2', $second['head']);

        $this->assertStringContainsString('noindex', $this->page('/categories/tables')['head']);
        foreach (['/categories/chairs?3' => 3, '/products/draft-table' => 1, '/products/none' => 1, '/categories/none' => 1, '/whatever' => 1] as $path => $number) {
            $this->assertSame(['status' => 404], $this->page(strtok($path, '?'), $number), $path);
        }
        $this->assertSame(['status' => 301, 'location' => 'https://shop.test/products/chair-1'], $this->page('/products/1'));
        $this->assertSame(['status' => 301, 'location' => 'https://shop.test/categories/chairs'], $this->page('/categories/1'));
    }

    public function test_the_home_page_and_the_sitemap_hold_only_what_can_be_bought(): void
    {
        DB::table('banners')->insert(['title' => 'Event chairs', 'subtitle' => 'From 10 pieces.', 'placement' => 'home_hero', 'is_active' => true, 'image_url' => 'banners/a.jpg']);
        $home = $this->page('/');
        $this->assertStringContainsString('<title>Products from China, delivered worldwide | Alladin</title>', $home['head']);
        $this->assertArrayHasKey('/api/v1/getProductsPublic?category_id=1&per_page=4', $home['data']);
        $this->assertSame('https://shop.test/', $this->schema($home, 'WebSite')['url']);

        $map = $this->get('/api/v1/storefront/sitemap')->assertOk();
        $this->assertStringContainsString('application/xml', $map->headers->get('Content-Type'));
        $urls = [];
        foreach (simplexml_load_string($map->getContent())->url as $url) {
            $urls[] = (string) $url->loc;
        }
        $this->assertContains('https://shop.test/products/chair-21', $urls);
        $this->assertContains('https://shop.test/categories/chairs', $urls);
        $this->assertNotContains('https://shop.test/products/draft-table', $urls);
        $this->assertNotContains('https://shop.test/categories/tables', $urls);
        // Every address in it really opens.
        foreach ($urls as $url) {
            $this->assertSame(200, $this->page(parse_url($url, PHP_URL_PATH) ?: '/')['status'], $url);
        }
    }

    public function test_the_returns_page_exists_only_when_the_owner_wrote_it(): void
    {
        $this->getJson('/api/v1/storefront/page?path=/returns')->assertJsonPath('status', 404);
        $this->getJson('/api/v1/getStoreThemePublic')->assertJsonPath('theme.has_returns_policy', false);
        StoreSetting::current()->update(['returns_policy' => 'Tell us within 7 days.']);
        $this->getJson('/api/v1/storefront/page?path=/returns')->assertJsonPath('status', 200)->assertSee('Tell us within 7 days.');
        $this->getJson('/api/v1/getReturnsPolicyPublic')->assertJsonPath('policy.content', 'Tell us within 7 days.');
        $this->get('/api/v1/storefront/sitemap')->assertSee('/returns')->assertDontSee('/terms');
        $this->getJson('/api/v1/storefront/page?path=/terms')->assertJsonPath('status', 404);
        StoreSetting::current()->update(['terms_of_service' => 'You pay by bank transfer.']);
        $this->getJson('/api/v1/storefront/page?path=/terms')->assertJsonPath('status', 200)->assertSee('You pay by bank transfer.');
        $this->getJson('/api/v1/getTermsPublic')->assertJsonPath('policy.content', 'You pay by bank transfer.');
    }
}
