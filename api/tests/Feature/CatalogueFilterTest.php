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
}
