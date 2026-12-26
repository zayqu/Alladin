<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class CatalogueFilterTest extends TestCase
{
    use RefreshDatabase;

    public function test_customers_filter_by_colour_and_by_price_in_their_currency(): void
    {
        $now = ['created_at' => now(), 'updated_at' => now()];
        DB::table('currencies')->delete();
        $tzs = DB::table('currencies')->insertGetId(['code' => 'TZS', 'name' => 'Shilling', 'symbol' => 'TZS', 'decimal_places' => 0, 'rate_to_tzs' => 1] + $now);
        $usd = DB::table('currencies')->insertGetId(['code' => 'USD', 'name' => 'Dollar', 'symbol' => '$', 'decimal_places' => 2, 'rate_to_tzs' => 2600] + $now);
        $category = fn ($name) => DB::table('categories')->insertGetId(['name' => $name, 'slug' => $name, 'is_active' => true] + $now);
        $chairs = $category('chairs');
        $category('empty');
        foreach ([['Gold chair', 22.74, 'Gold', 'active'], ['White chair', 40, 'White', 'active'], ['Draft chair', 10, 'Pink', 'draft']] as [$name, $price, $color, $status]) {
            $id = DB::table('products')->insertGetId(['name' => $name, 'slug' => str($name)->slug(), 'category_id' => $chairs, 'price' => $price, 'currency_code' => 'USD', 'stock_quantity' => 5, 'status' => $status] + $now);
            DB::table('product_images')->insert(['product_id' => $id, 'path' => 'x.jpg', 'color' => $color] + $now);
        }
        $find = function (array $query) {
            $response = $this->getJson('/api/v1/getProductsPublic?'.http_build_query($query))->assertOk();
            $this->assertSame(['Gold', 'White'], $response->json('colors'));

            return collect($response->json('products.data'))->pluck('name')->sort()->values()->all();
        };

        $this->assertSame(['Gold chair', 'White chair'], $find([]));
        $this->assertSame(['Gold chair'], $find(['color' => 'Gold']));
        $this->assertSame(['White chair'], $find(['min_price' => 30, 'currency_id' => $usd]));
        $this->assertSame(['Gold chair'], $find(['max_price' => 22.74, 'currency_id' => $usd]));
        // Shown as TZS 59,124, although the exact price is a little higher.
        $this->assertSame(['Gold chair'], $find(['min_price' => 59124, 'max_price' => 59124, 'currency_id' => $tzs, 'sort' => 'price_asc']));
        $this->assertSame(['Gold chair', 'White chair'], $find(['min_price' => 'abc']));
        // Typed in dollars, now looking in shillings: the same budget.
        $this->assertSame(['Gold chair'], $find(['max_price' => 24, 'price_currency' => 'USD', 'currency_id' => $tzs]));

        $categories = $this->getJson('/api/v1/getCategoriesPublic')->assertOk()->json('categories.data');
        $this->assertSame([['chairs', 2]], array_map(fn ($c) => [$c['name'], (int) $c['product_count']], $categories));
    }

    public function test_a_category_without_a_picture_shows_one_of_its_products(): void
    {
        $now = ['created_at' => now(), 'updated_at' => now()];
        $parent = DB::table('categories')->insertGetId(['name' => 'Chairs', 'slug' => 'chairs', 'is_active' => true] + $now);
        $child = DB::table('categories')->insertGetId(['name' => 'VIP', 'slug' => 'vip', 'is_active' => true, 'parent_id' => $parent] + $now);
        DB::table('categories')->insert(['name' => 'Own picture', 'slug' => 'own', 'is_active' => true, 'parent_id' => null, 'image_path' => 'https://cdn.example.com/own.jpg'] + $now);
        $own = DB::table('categories')->where('slug', 'own')->value('id');
        foreach ([['a', $parent], ['b', $child], ['c', $own]] as [$name, $category]) {
            $id = DB::table('products')->insertGetId(['name' => $name, 'slug' => $name, 'category_id' => $category, 'price' => 1, 'currency_code' => 'TZS', 'stock_quantity' => 5, 'status' => 'active'] + $now);
            DB::table('product_images')->insert(['product_id' => $id, 'path' => 'x', 'image_url' => "https://cdn.example.com/{$name}.jpg"] + $now);
        }

        $photos = collect($this->getJson('/api/v1/getCategoriesPublic')->assertOk()->json('categories.data'))->pluck('image_url', 'name')->all();
        $this->assertEquals(['Chairs' => 'https://cdn.example.com/a.jpg', 'VIP' => 'https://cdn.example.com/b.jpg', 'Own picture' => 'https://cdn.example.com/own.jpg'], $photos);
        $this->assertNull(collect($this->getJson('/api/v1/getCategoriesPublic')->json('categories.data'))->firstWhere('name', 'VIP')['image_path']);
    }

    public function test_customers_find_products_with_english_and_kiswahili_words(): void
    {
        $now = ['created_at' => now(), 'updated_at' => now()];
        $categories = [];
        foreach (['Chairs', 'Lighting'] as $name) {
            $categories[$name] = DB::table('categories')->insertGetId(['name' => $name, 'slug' => strtolower($name), 'is_active' => true] + $now);
        }
        foreach ([
            ['Oval Medallion', 'Chairs', 'Goes well with round tables.', 'Gold', 1],
            ['Open Ring Chair', 'Chairs', 'Made for weddings.', 'Silver', 2],
            ['Crystal Lamp', 'Lighting', null, null, 3],
        ] as [$name, $category, $text, $color, $order]) {
            $id = DB::table('products')->insertGetId(['name' => $name, 'slug' => str($name)->slug(), 'category_id' => $categories[$category], 'description' => $text, 'price' => 10, 'currency_code' => 'TZS', 'stock_quantity' => 5, 'status' => 'active', 'sort_order' => $order] + $now);
            DB::table('product_images')->insert(['product_id' => $id, 'path' => 'x.jpg', 'color' => $color] + $now);
        }
        $find = fn (string $words, array $more = []) => $this->getJson('/api/v1/getProductsPublic?'.http_build_query(['search' => $words] + $more))->assertOk()->json('products.data.*.name');

        // What it is for only puts the best first.
        foreach (['viti vya harusi', 'Viti vya sherehe', 'viti vya ukumbini', 'wedding chairs', 'banquet chairs'] as $words) {
            $this->assertSame(['Open Ring Chair', 'Oval Medallion'], $find($words), $words);
        }
        $this->assertSame(['Oval Medallion', 'Open Ring Chair'], $find('viti'));
        $this->assertSame(['Oval Medallion'], $find('viti vya dhahabu'));
        $this->assertSame(['Oval Medallion'], $find('gold oval'));
        $this->assertSame(['Open Ring Chair'], $find('harusi'));
        $this->assertSame(['Crystal Lamp'], $find('taa'));
        $this->assertSame(['Open Ring Chair'], $find('chairs', ['color' => 'Silver']));
        // A chair that mentions tables is not a table, and unknown words find nothing.
        foreach (['meza', 'tables', 'simu', 'viti vya simu', '%%%'] as $words) {
            $this->assertSame([], $find($words), $words);
        }
    }
}
