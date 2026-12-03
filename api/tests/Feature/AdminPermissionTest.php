<?php

namespace Tests\Feature;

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
