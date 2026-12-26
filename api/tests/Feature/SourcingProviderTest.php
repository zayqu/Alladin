<?php

namespace Tests\Feature;

use App\Models\User;
use Database\Seeders\AdminPermissionSeeder;
use Database\Seeders\AdminUserSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class SourcingProviderTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed([RoleSeeder::class, AdminUserSeeder::class]);
        User::firstOrCreate(['email' => 'manager@alladin.store'], ['name' => 'Manager', 'password' => 'secret123', 'role_id' => $this->user('admin@alladin.store')->role_id]);
        $this->seed(AdminPermissionSeeder::class);
    }

    private function user(string $email): User
    {
        return User::where('email', $email)->firstOrFail();
    }

    public function test_admin_manages_providers_and_keys_stay_hidden(): void
    {
        Sanctum::actingAs($this->user('admin@alladin.store'));
        $this->getJson('/api/v1/admin/getSourcingProviders')->assertOk()->assertJsonCount(5, 'candidates');
        $this->postJson('/api/v1/admin/addSourcingProvider', [
            'provider_code' => '1688', 'display_name' => '1688', 'credentials' => ['api_key' => 'k', 'api_secret' => 'top-secret'],
        ])->assertSuccessful();

        $row = DB::table('sourcing_providers')->first();
        $this->assertFalse((bool) $row->is_active);
        $this->assertStringNotContainsString('top-secret', $row->credentials);
        $this->getJson("/api/v1/admin/getSourcingProvider/{$row->id}")->assertOk()->assertDontSee('top-secret');
        $this->putJson("/api/v1/admin/updateSourcingProvider/{$row->id}", ['is_active' => true])->assertOk();
        $this->assertTrue((bool) DB::table('sourcing_providers')->value('is_active'));
        $this->deleteJson("/api/v1/admin/deleteSourcingProvider/{$row->id}")->assertOk();
        $this->getJson('/api/v1/admin/getSourcingProviders')->assertJsonCount(5, 'candidates');
    }

    public function test_manager_cannot_open_sourcing(): void
    {
        Sanctum::actingAs($this->user('manager@alladin.store'));
        $this->getJson('/api/v1/admin/getSourcingProviders')->assertForbidden();
    }

    public function test_menu_migration_gives_it_to_gateway_admins_and_changes_nobody_else(): void
    {
        // The live site as it is before the update: no Sourcing menu.
        DB::table('menus')->where('code', 'sourcing')->delete();
        DB::table('user_rights')->whereIn('submenu_id', DB::table('submenus')->where('code', 'src-providers')->pluck('id'))->delete();
        $manager = $this->user('manager@alladin.store')->id;
        $before = DB::table('user_rights')->orderBy('id')->pluck('id')->all();

        $migration = require database_path('migrations/2026_12_26_100000_add_sourcing_menu.php');
        $migration->up();
        $migration->up(); // safe to repeat

        $new = DB::table('user_rights')->whereNotIn('id', $before)->get();
        $this->assertCount(count($before), DB::table('user_rights')->whereIn('id', $before)->get());
        $this->assertCount(4, $new);
        $this->assertSame([$this->user('admin@alladin.store')->id], $new->pluck('user_id')->unique()->values()->all());
        $this->assertFalse($new->contains('user_id', $manager));
    }

    public function test_reseeding_keeps_rights_changed_in_the_panel(): void
    {
        $manager = $this->user('manager@alladin.store')->id;
        DB::table('user_rights')->where('user_id', $manager)->limit(5)->delete();
        $count = DB::table('user_rights')->where('user_id', $manager)->count();

        $this->seed(AdminPermissionSeeder::class);

        $this->assertSame($count, DB::table('user_rights')->where('user_id', $manager)->count());
    }
}
