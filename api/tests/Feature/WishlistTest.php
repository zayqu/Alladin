<?php

namespace Tests\Feature;

use App\Models\User;
use App\Models\Wishlist;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class WishlistTest extends TestCase
{
    use RefreshDatabase;

    private function seedProduct(): int
    {
        $categoryId = DB::table('categories')->insertGetId([
            'name' => 'Accessories',
            'slug' => 'accessories',
            'sort_order' => 0,
            'is_active' => true,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return DB::table('products')->insertGetId([
            'category_id' => $categoryId,
            'name' => 'Test Cable',
            'slug' => 'test-cable',
            'price' => 10000,
            'currency_code' => 'TZS',
            'stock_quantity' => 50,
            'status' => 'active',
            'sort_order' => 0,
            'created_at' => now(),
            'updated_at' => now(),
        ]);
    }

    private function seedCustomer(): User
    {
        $customerRoleId = DB::table('roles')->insertGetId([
            'name' => 'customer',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return User::create([
            'name' => 'Buyer',
            'email' => 'buyer@example.com',
            'password' => Hash::make('secret123'),
            'role_id' => $customerRoleId,
            'country_code' => '+255',
            'phone' => '712345678',
        ]);
    }

    public function test_customer_can_add_product_to_wishlist(): void
    {
        $user = $this->seedCustomer();
        $productId = $this->seedProduct();
        Sanctum::actingAs($user);

        $response = $this->postJson('/api/v1/customer/addToWishlist', [
            'product_id' => $productId,
        ]);

        $response->assertCreated();
        $this->assertDatabaseHas('wishlists', [
            'user_id' => $user->id,
            'product_id' => $productId,
            'deleted_at' => null,
        ]);
    }

    public function test_customer_can_re_add_soft_deleted_wishlist_item(): void
    {
        $user = $this->seedCustomer();
        $productId = $this->seedProduct();
        Sanctum::actingAs($user);

        Wishlist::create([
            'user_id' => $user->id,
            'product_id' => $productId,
        ]);
        Wishlist::where('user_id', $user->id)
            ->where('product_id', $productId)
            ->delete();

        $response = $this->postJson('/api/v1/customer/addToWishlist', [
            'product_id' => $productId,
        ]);

        $response->assertCreated();
        $this->assertDatabaseHas('wishlists', [
            'user_id' => $user->id,
            'product_id' => $productId,
            'deleted_at' => null,
        ]);
    }

    public function test_wishlist_and_product_page_both_give_the_main_photo(): void
    {
        $user = $this->seedCustomer();
        $productId = $this->seedProduct();
        foreach (['side.jpg' => false, 'main.jpg' => true] as $file => $primary) {
            DB::table('product_images')->insert([
                'product_id' => $productId, 'path' => 'products/'.$file, 'image_url' => 'https://cdn.example.com/'.$file,
                'is_primary' => $primary, 'sort_order' => 0, 'created_at' => now(), 'updated_at' => now(),
            ]);
        }
        Wishlist::create(['user_id' => $user->id, 'product_id' => $productId]);
        Sanctum::actingAs($user);

        $this->getJson('/api/v1/customer/getWishlist')->assertOk()->assertJsonPath('items.0.primary_image', 'https://cdn.example.com/main.jpg');
        $this->getJson('/api/v1/getProductPublic/'.$productId)->assertOk()->assertJsonPath('product.primary_image', 'https://cdn.example.com/main.jpg');
    }
}
