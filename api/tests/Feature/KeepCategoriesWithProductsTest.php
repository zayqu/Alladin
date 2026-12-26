<?php

namespace Tests\Feature;

use App\Models\User;
use App\Services\AdminPermissionService;
use Database\Seeders\AdminPermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class KeepCategoriesWithProductsTest extends TestCase
{
    use RefreshDatabase;

    public function test_categories_and_brands_with_products_cannot_be_deleted(): void
    {
        $this->seed(AdminPermissionSeeder::class);
        $role = DB::table('roles')->where('name', 'admin')->value('id') ?? DB::table('roles')->insertGetId(['name' => 'admin']);
        $admin = User::create(['name' => 'A', 'email' => 'a@shop.test', 'password' => 'secret123', 'role_id' => $role]);
        app(AdminPermissionService::class)->grantAllRights($admin->id);
        Sanctum::actingAs($admin);
        $category = fn ($slug, $parent = null) => DB::table('categories')->insertGetId(['name' => $slug, 'slug' => $slug, 'is_active' => true, 'parent_id' => $parent]);
        $parent = $category('parent');
        $full = $category('full', $parent);
        [$empty, $emptyParent] = [$category('empty'), $category('empty-parent')];
        $emptyChild = $category('empty-child', $emptyParent);
        $brands = array_map(fn ($name) => DB::table('brands')->insertGetId(['name' => $name, 'slug' => $name]), ['used', 'unused']);
        DB::table('products')->insert(['category_id' => $full, 'brand_id' => $brands[0], 'name' => 'Lamp', 'slug' => 'lamp', 'price' => 1, 'currency_code' => 'TZS', 'stock_quantity' => 5, 'status' => 'draft']);

        $this->deleteJson("/api/v1/admin/deleteCategory/{$full}")->assertStatus(422)->assertJsonPath('error', 'This category has 1 product. Move them to another category first.');
        $this->deleteJson("/api/v1/admin/deleteCategory/{$parent}")->assertStatus(422);
        $this->postJson('/api/v1/admin/deleteCategoriesBatch', ['category_ids' => [$parent, $full, $empty, $emptyParent, $emptyChild]])
            ->assertOk()->assertExactJson(['deleted_count' => 3, 'unavailable_count' => 2]);
        $this->assertSame(['full', 'parent'], DB::table('categories')->whereNull('deleted_at')->whereIn('id', [$parent, $full, $empty, $emptyParent, $emptyChild])->orderBy('slug')->pluck('slug')->all());

        $this->deleteJson("/api/v1/admin/deleteBrand/{$brands[0]}")->assertStatus(422);
        $this->postJson('/api/v1/admin/deleteBrandsBatch', ['brand_ids' => $brands])->assertOk()->assertExactJson(['deleted_count' => 1, 'unavailable_count' => 1]);
    }
}
