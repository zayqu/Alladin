<?php

namespace Tests\Feature;

use App\Models\User;
use Database\Seeders\AdminPermissionSeeder;
use Database\Seeders\AdminUserSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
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

    private function add(string $code, array $keys): int
    {
        $this->postJson('/api/v1/admin/addSourcingProvider', ['provider_code' => $code, 'display_name' => $code, 'credentials' => $keys])->assertCreated();

        return DB::table('sourcing_providers')->where('provider_code', $code)->value('id');
    }

    private function cj(array $signIn, array $search = ['code' => 200, 'data' => []]): void
    {
        Http::fake(['*/getAccessToken' => Http::response($signIn), '*/product/listV2*' => Http::response($search), '*' => Http::response('', 500)]);
    }

    public function test_admin_manages_providers_and_keys_stay_hidden(): void
    {
        Http::fake();
        Sanctum::actingAs($this->user('admin@alladin.store'));
        $candidates = collect($this->getJson('/api/v1/admin/getSourcingProviders')->assertOk()->assertJsonCount(5, 'candidates')->json('candidates'))->keyBy('provider_code');
        $this->assertSame(['api_key'], array_column($candidates['cjdropshipping']['credential_fields'], 'key'));
        $this->assertSame(['app_key', 'app_secret', 'access_token'], array_column($candidates['1688']['credential_fields'], 'key'));
        $this->assertSame(['cjdropshipping'], $candidates->where('can_connect', true)->keys()->all());

        $id = $this->add('1688', ['app_key' => 'k', 'app_secret' => 'top-secret']);
        $this->assertStringNotContainsString('top-secret', DB::table('sourcing_providers')->value('credentials'));
        $this->getJson("/api/v1/admin/getSourcingProvider/{$id}")->assertOk()->assertDontSee('top-secret');

        // No connection exists for it, so it can neither be tested nor switched on.
        $this->postJson("/api/v1/admin/testSourcingProvider/{$id}")->assertStatus(422);
        $this->putJson("/api/v1/admin/updateSourcingProvider/{$id}", ['is_active' => true])->assertStatus(422);
        Http::assertNothingSent();

        $this->deleteJson("/api/v1/admin/deleteSourcingProvider/{$id}")->assertOk();
        $this->getJson('/api/v1/admin/getSourcingProviders')->assertJsonCount(5, 'candidates');
    }

    public function test_connected_only_after_the_provider_really_answered(): void
    {
        Sanctum::actingAs($this->user('admin@alladin.store'));
        $this->cj(['code' => 200, 'data' => ['accessToken' => 'the-token']]);
        $id = $this->add('cjdropshipping', ['api_key' => 'cj-key']);
        $this->getJson("/api/v1/admin/getSourcingProvider/{$id}")->assertJsonPath('provider.check_ok', null);
        $this->putJson("/api/v1/admin/updateSourcingProvider/{$id}", ['is_active' => true])->assertStatus(422);

        $this->postJson("/api/v1/admin/testSourcingProvider/{$id}")->assertOk()->assertJsonPath('provider.check_ok', true)->assertDontSee('the-token')->assertDontSee('cj-key');
        Http::assertSent(fn ($r) => str_contains($r->url(), 'listV2') && $r->hasHeader('CJ-Access-Token', 'the-token'));
        $this->putJson("/api/v1/admin/updateSourcingProvider/{$id}", ['is_active' => true])->assertOk();

        // Saving without new keys keeps the result; new keys ask for a new test.
        $this->putJson("/api/v1/admin/updateSourcingProvider/{$id}", ['display_name' => 'CJ', 'credentials' => ['api_key' => '']])->assertOk();
        $this->getJson("/api/v1/admin/getSourcingProvider/{$id}")->assertJsonPath('provider.check_ok', true)->assertJsonPath('provider.is_active', true);
        $this->putJson("/api/v1/admin/updateSourcingProvider/{$id}", ['credentials' => ['api_key' => 'other']])->assertOk();
        $this->getJson("/api/v1/admin/getSourcingProvider/{$id}")->assertJsonPath('provider.check_ok', null)->assertJsonPath('provider.is_active', false);
    }

    public function test_a_refusal_is_shown_in_plain_words(): void
    {
        Sanctum::actingAs($this->user('admin@alladin.store'));
        $this->cj(['code' => 200, 'data' => ['accessToken' => 't']], ['code' => 1600014, 'message' => 'disabled', 'data' => null]);
        $id = $this->add('cjdropshipping', ['api_key' => 'k']);
        $answer = $this->postJson("/api/v1/admin/testSourcingProvider/{$id}")->assertOk()->assertJsonPath('provider.check_ok', false);
        $this->assertStringContainsString('30 days', $answer->json('provider.check_message'));
        $this->putJson("/api/v1/admin/updateSourcingProvider/{$id}", ['is_active' => true])->assertStatus(422);
    }

    public function test_no_answer_from_the_provider_is_a_result_not_a_crash(): void
    {
        Sanctum::actingAs($this->user('admin@alladin.store'));
        Http::fake(fn () => throw new ConnectionException('timeout'));
        $id = $this->add('cjdropshipping', ['api_key' => 'k']);
        $this->postJson("/api/v1/admin/testSourcingProvider/{$id}")->assertOk()->assertJsonPath('provider.check_ok', false);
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
