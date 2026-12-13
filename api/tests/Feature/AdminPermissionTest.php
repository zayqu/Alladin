<?php

namespace Tests\Feature;

use App\Models\Product;
use App\Models\User;
use App\Services\AdminPermissionService;
use Database\Seeders\AdminPanelDemoSeeder;
use Database\Seeders\AdminPermissionSeeder;
use Database\Seeders\AdminUserSeeder;
use Database\Seeders\CurrencySeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AdminPermissionTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed([
            RoleSeeder::class,
            CurrencySeeder::class,
            AdminUserSeeder::class,
            AdminPanelDemoSeeder::class,
            AdminPermissionSeeder::class,
        ]);

        if (! User::where('email', 'staff@alladin.store')->exists()) {
            $staffRoleId = DB::table('roles')->where('name', 'staff')->value('id');
            User::create([
                'name' => 'Shop Staff',
                'email' => 'staff@alladin.store',
                'password' => Hash::make('password'),
                'role_id' => $staffRoleId,
            ]);
            $this->seed(AdminPermissionSeeder::class);
        }
    }

    public function test_staff_cannot_access_tax_rules(): void
    {
        $staff = User::where('email', 'staff@alladin.store')->firstOrFail();
        Sanctum::actingAs($staff);

        $this->getJson('/api/v1/admin/getTaxRules')->assertForbidden();
    }

    public function test_staff_can_view_categories_but_not_delete(): void
    {
        $staff = User::where('email', 'staff@alladin.store')->firstOrFail();
        Sanctum::actingAs($staff);

        $this->getJson('/api/v1/admin/getCategories')->assertOk();
        $this->deleteJson('/api/v1/admin/deleteCategory/1')->assertForbidden();
    }

    public function test_get_my_permissions_returns_filtered_menus_for_staff(): void
    {
        $staff = User::where('email', 'staff@alladin.store')->firstOrFail();
        Sanctum::actingAs($staff);

        $response = $this->getJson('/api/v1/admin/getMyPermissions')->assertOk();
        $menuCodes = collect($response->json('menus'))->pluck('code')->all();

        $this->assertContains('catalogue', $menuCodes);
        $this->assertNotContains('settings', $menuCodes);
        $this->assertNotContains('payments', $menuCodes);
    }

    public function test_admin_has_full_menu_tree(): void
    {
        $admin = User::where('email', 'admin@alladin.store')->firstOrFail();
        Sanctum::actingAs($admin);

        $response = $this->getJson('/api/v1/admin/getMyPermissions')->assertOk();
        $menuCodes = collect($response->json('menus'))->pluck('code')->all();

        $this->assertContains('settings', $menuCodes);
        $this->assertContains('payments', $menuCodes);
    }

    public function test_admin_can_create_and_edit_a_product_minimum_order(): void
    {
        Sanctum::actingAs(User::where('email', 'admin@alladin.store')->firstOrFail());
        $categoryId = DB::table('categories')->insertGetId(['name' => 'Test event chairs', 'slug' => 'test-event-chairs']);
        $created = $this->postJson('/api/v1/admin/addProduct', [
            'category_id' => $categoryId,
            'name' => 'Test event chair',
            'price' => 10000,
            'currency_code' => 'TZS',
            'stock_quantity' => 100,
            'status' => 'active',
            'minimum_order_quantity' => 10,
        ])->assertCreated()->assertJsonPath('product.minimum_order_quantity', 10);

        $id = $created->json('product.id');
        $this->putJson("/api/v1/admin/updateProduct/{$id}", ['minimum_order_quantity' => 12])->assertOk();
        $this->getJson("/api/v1/admin/getProduct/{$id}")->assertOk()->assertJsonPath('product.minimum_order_quantity', 12);
        $this->getJson("/api/v1/getProductPublic/{$id}")->assertOk()->assertJsonPath('product.minimum_order_quantity', 12);
        $this->putJson("/api/v1/admin/updateProduct/{$id}", ['minimum_order_quantity' => 0])
            ->assertUnprocessable()->assertJsonValidationErrors('minimum_order_quantity');
    }

    public function test_batch_delete_requires_delete_permission_and_only_removes_selected_products(): void
    {
        $category = DB::table('categories')->insertGetId(['name' => 'Batch catalog', 'slug' => 'batch-catalog']);
        $products = collect(['batch-one', 'batch-two', 'batch-keep'])->map(fn ($slug) => Product::create([
            'category_id' => $category,
            'name' => $slug,
            'slug' => $slug,
            'price' => 100,
            'currency_code' => 'USD',
            'status' => 'active',
        ]));
        [$first, $second, $keep] = $products->all();
        $route = '/api/v1/admin/deleteProductsBatch';
        $selection = ['product_ids' => [$first->id, $second->id]];

        Sanctum::actingAs(User::where('email', 'staff@alladin.store')->firstOrFail());
        $this->postJson($route, $selection)->assertForbidden();
        $this->assertDatabaseHas('products', ['id' => $first->id, 'deleted_at' => null]);

        Sanctum::actingAs(User::where('email', 'admin@alladin.store')->firstOrFail());
        $this->postJson($route, ['product_ids' => [$first->id, $first->id]])
            ->assertUnprocessable()->assertJsonValidationErrors('product_ids.0');
        $this->postJson($route, $selection)->assertOk()->assertExactJson(['deleted_count' => 2, 'unavailable_count' => 0]);
        $this->assertSoftDeleted($first);
        $this->assertSoftDeleted($second);
        $this->assertDatabaseHas('products', ['id' => $keep->id, 'deleted_at' => null]);
        $this->getJson('/api/v1/getProductPublic/'.$first->id)->assertNotFound();
        $this->postJson($route, $selection)->assertOk()->assertExactJson(['deleted_count' => 0, 'unavailable_count' => 2]);
    }

    public function test_update_user_rights_persists_to_database(): void
    {
        $admin = User::where('email', 'admin@alladin.store')->firstOrFail();
        $staff = User::where('email', 'staff@alladin.store')->firstOrFail();
        Sanctum::actingAs($admin);

        $taxSub = DB::table('submenus')->where('code', 'set-tax')->first();
        $viewAction = DB::table('actions')->where('code', 'view')->value('id');

        $this->putJson("/api/v1/admin/updateUserRights/{$staff->id}", [
            'rights' => [[
                'menu_id' => $taxSub->menu_id,
                'submenu_id' => $taxSub->id,
                'action_id' => $viewAction,
            ]],
        ])->assertOk();

        $this->assertTrue(
            app(AdminPermissionService::class)->userCan($staff->id, 'set-tax', 'view')
        );
    }
}
