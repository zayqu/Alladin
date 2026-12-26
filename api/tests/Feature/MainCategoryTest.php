<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class MainCategoryTest extends TestCase
{
    use RefreshDatabase;

    public function test_a_main_category_shows_products_of_its_sub_categories(): void
    {
        $category = fn ($name, $parent = null) => DB::table('categories')->insertGetId([
            'name' => $name, 'slug' => $name, 'parent_id' => $parent, 'is_active' => true, 'created_at' => now(), 'updated_at' => now(),
        ]);
        $chairs = $category('chairs');
        $bar = $category('bar-chairs', $chairs);
        $tables = $category('tables');
        foreach ([$chairs, $bar, $tables] as $id) {
            DB::table('products')->insert([
                'name' => "P$id", 'slug' => "p$id", 'category_id' => $id, 'price' => 10, 'stock_quantity' => 5,
                'status' => 'active', 'created_at' => now(), 'updated_at' => now(),
            ]);
        }

        $names = fn ($query) => collect($this->getJson("/api/v1/getProductsPublic?$query")->assertOk()->json('products.data'))->pluck('name')->sort()->values()->all();

        $this->assertSame(["P$chairs", "P$bar"], $names('category=chairs'));
        $this->assertSame(["P$chairs", "P$bar"], $names("category_id=$chairs"));
        $this->assertSame(["P$bar"], $names('category=bar-chairs'));
        $this->assertSame(["P$tables"], $names("category=$tables"));
        $this->assertCount(3, $names(''));
    }
}
