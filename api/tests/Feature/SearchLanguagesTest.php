<?php

namespace Tests\Feature;

use App\Models\Product;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class SearchLanguagesTest extends TestCase
{
    use RefreshDatabase;

    public static function searches(): array
    {
        $gold = ['gold-chair'];
        $chairs = ['gold-chair', 'white-chair'];

        return [
            ['gold chairs', $gold], ['viti vya dhahabu', $gold], ['chaises dorées', $gold], ['sillas doradas', $gold], ['cadeiras douradas', $gold], ['sedie oro', $gold],
            ['goldene Stühle', $gold], ['altın sandalye', $gold], ['золотые стулья', $gold], ['كراسي ذهبية', $gold], ['الكراسي', $chairs], ['सुनहरी कुर्सी', $gold], ['金色椅子', $gold], ['kursi emas', $gold],
            ['chaises de mariage', $chairs], ['婚礼椅子', $chairs], ['Hochzeit Stuhl', $chairs], ['شادي', []],
            ['table ronde', ['round-table']], ['mesa redonda', ['round-table']], ['圆桌', ['round-table']], ['круглый стол', ['round-table']],
            ['chairs', $chairs], ['silla negra', []], ['spaceship', []],
            ['viti vya harusi kwa jumla', $chairs], ['gold chairs wholesale', $gold], ['chaises en gros', $chairs], ['sillas al por mayor', $chairs], ['bei ya viti', $chairs], ['批发椅子', $chairs], ['meza kwa jumla', ['round-table']], ['spaceship wholesale', []], ['jumla', [...$chairs, 'round-table']],
        ];
    }

    #[DataProvider('searches')]
    public function test_customers_find_products_in_their_own_language(string $typed, array $found): void
    {
        DB::table('categories')->insert([['id' => 1, 'name' => 'Chairs', 'slug' => 'chairs', 'is_active' => true], ['id' => 2, 'name' => 'Tables', 'slug' => 'tables', 'is_active' => true]]);
        foreach ([[1, 'Gold Chair'], [1, 'White Chair'], [2, 'Round Table']] as [$category, $name]) {
            Product::create(['category_id' => $category, 'name' => $name, 'slug' => str($name)->slug(), 'description' => 'For weddings and events.', 'price' => 10, 'currency_code' => 'USD', 'stock_quantity' => 10, 'status' => 'active']);
        }

        $this->assertEqualsCanonicalizing($found, $this->getJson('/api/v1/getProductsPublic?search='.urlencode($typed))->assertOk()->json('products.data.*.slug'), $typed);
    }
}
