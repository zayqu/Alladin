<?php

namespace Tests\Feature;

use App\Models\Product;
use App\Models\User;
use Database\Seeders\AdminPermissionSeeder;
use Database\Seeders\AdminUserSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class PhotoSearchTest extends TestCase
{
    use RefreshDatabase;

    private function photo(string $name, string $status = 'active'): array
    {
        $category = DB::table('categories')->where('slug', 'chairs')->value('id')
            ?? DB::table('categories')->insertGetId(['name' => 'Chairs', 'slug' => 'chairs', 'is_active' => true]);
        $product = Product::create(['category_id' => $category, 'name' => $name, 'slug' => $name, 'price' => 10, 'currency_code' => 'TZS', 'stock_quantity' => 10, 'status' => $status]);

        return [$product->id, DB::table('product_images')->insertGetId(['product_id' => $product->id, 'path' => "products/$name.jpg", 'is_primary' => true, 'sort_order' => 0])];
    }

    public function test_admin_reads_photos_once_and_customers_only_get_products_on_sale(): void
    {
        $this->seed([RoleSeeder::class, AdminUserSeeder::class, AdminPermissionSeeder::class]);
        [$chair, $chairPhoto] = $this->photo('chair');
        [, $draftPhoto] = $this->photo('draft', 'draft');

        $this->postJson('/api/v1/admin/savePhotoCode', ['id' => $chairPhoto, 'code' => '1:AAAA'])->assertUnauthorized();
        Sanctum::actingAs(User::factory()->create());
        $this->postJson('/api/v1/admin/savePhotoCode', ['id' => $chairPhoto, 'code' => '1:AAAA'])->assertForbidden();

        Sanctum::actingAs(User::where('email', 'admin@alladin.store')->firstOrFail());
        $this->assertSame([$chairPhoto, $draftPhoto], $this->getJson('/api/v1/admin/getPhotosToRead?version=1')->assertOk()->json('photos.*.id'));
        $this->postJson('/api/v1/admin/savePhotoCode', ['id' => $chairPhoto, 'code' => '<b>'])->assertUnprocessable();
        foreach ([$chairPhoto, $draftPhoto] as $id) {
            $this->postJson('/api/v1/admin/savePhotoCode', ['id' => $id, 'code' => '1:AAAA'])->assertOk();
        }
        $this->getJson('/api/v1/admin/getPhotosToRead?version=1')->assertOk()->assertJsonCount(0, 'photos');
        // A new model reads every photo again.
        $this->getJson('/api/v1/admin/getPhotosToRead?version=2')->assertOk()->assertJsonCount(2, 'photos');

        $mark = $this->getJson('/api/v1/getPhotoCodesPublic')->assertOk()->assertExactJson(['photos' => [['product_id' => $chair, 'code' => '1:AAAA']]])->headers->get('ETag');
        // Nothing changed: nothing is sent again. A photo read once more counts as a change.
        $this->assertSame('', $this->getJson('/api/v1/getPhotoCodesPublic', ['If-None-Match' => $mark])->assertStatus(304)->getContent());
        $this->postJson('/api/v1/admin/savePhotoCode', ['id' => $chairPhoto, 'code' => '1:BBBB'])->assertOk();
        $this->getJson('/api/v1/getPhotoCodesPublic', ['If-None-Match' => $mark])->assertOk()->assertJsonPath('photos.0.code', '1:BBBB');
        $this->assertSame(1, DB::table('product_photo_codes')->where('product_image_id', $chairPhoto)->count());
        DB::table('product_images')->where('id', $chairPhoto)->update(['deleted_at' => now()]);
        $this->getJson('/api/v1/getPhotoCodesPublic')->assertOk()->assertJsonCount(0, 'photos');
    }

    public function test_products_can_be_asked_for_by_number(): void
    {
        [$one] = $this->photo('one');
        $this->photo('two');
        [$three] = $this->photo('three');
        $this->assertEqualsCanonicalizing([$one, $three], $this->getJson("/api/v1/getProductsPublic?ids=$one,$three")->assertOk()->json('products.data.*.id'));
        $this->getJson('/api/v1/getProductsPublic?ids=0')->assertOk()->assertJsonCount(0, 'products.data');
    }
}
