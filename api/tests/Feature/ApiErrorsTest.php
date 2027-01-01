<?php

namespace Tests\Feature;

use App\Models\User;
use App\Support\CheckoutGateways;
use Database\Seeders\AdminPermissionSeeder;
use Database\Seeders\AdminUserSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Route;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ApiErrorsTest extends TestCase
{
    use RefreshDatabase;

    /** FB-078: a page instead of data would read as "no internet" in the app. */
    public function test_every_error_of_the_api_is_data_also_for_a_plain_browser(): void
    {
        Route::middleware('api')->get('api/v1/testBreaks', fn () => throw new \RuntimeException('secret words'));
        $browser = ['Accept' => 'text/html,application/xhtml+xml'];
        foreach (['customer/getConversations' => 401, 'customer/getNotices' => 401, 'admin/getOrders' => 401, 'nothingHere' => 404, 'checkout' => 405, 'testBreaks' => 500] as $path => $status) {
            $answer = $this->get('/api/v1/'.$path, $browser)->assertStatus($status);
            $this->assertStringContainsString('application/json', (string) $answer->headers->get('content-type'), $path);
        }
        Config::set('app.debug', false);
        $this->get('/api/v1/testBreaks', $browser)->assertStatus(500)->assertDontSee('secret words');
    }

    private function payPal(array $row): int
    {
        DB::table('payment_gateways')->where('provider_code', 'paypal')->update($row);

        return DB::table('payment_gateways')->where('provider_code', 'paypal')->value('id');
    }

    private function offered(string $environment): array
    {
        $this->app['env'] = $environment;
        $codes = CheckoutGateways::available()->pluck('value')->all();
        $this->app['env'] = 'testing';

        return $codes;
    }

    /** FB-099: test keys never reach customers, a test copy never takes real money, and broken keys stop the payment. */
    public function test_test_mode_and_live_mode_never_mix(): void
    {
        $this->seed([RoleSeeder::class, AdminUserSeeder::class, AdminPermissionSeeder::class]);
        Sanctum::actingAs(User::where('email', 'admin@alladin.store')->firstOrFail());
        $id = $this->payPal(['is_active' => true, 'mode' => 'test']);
        $keys = ['client_id' => 'i', 'client_secret' => 's'];

        $this->putJson("/api/v1/admin/updateGateway/{$id}", ['credentials' => $keys])->assertOk();
        $this->assertSame([[], ['paypal']], [$this->offered('production'), $this->offered('staging')]);
        $this->putJson("/api/v1/admin/updateGateway/{$id}", ['mode' => 'live'])->assertStatus(422);
        $this->putJson("/api/v1/admin/updateGateway/{$id}", ['mode' => 'live', 'credentials' => ['client_id' => 'i']])->assertStatus(422);
        $this->putJson("/api/v1/admin/updateGateway/{$id}", ['mode' => 'live', 'credentials' => $keys])->assertOk();
        $this->assertSame([['paypal'], []], [$this->offered('production'), $this->offered('staging')]);

        // Switched on with test keys on the real shop: saved, but off.
        $this->app['env'] = 'production';
        $this->putJson("/api/v1/admin/updateGateway/{$id}", ['mode' => 'test', 'is_active' => true, 'credentials' => $keys])->assertStatus(422);
        $this->app['env'] = 'testing';
        $this->assertSame(0, (int) DB::table('payment_gateways')->where('id', $id)->value('is_active'));

        // Keys that cannot be read: the older keys of the server do not take their place.
        Config::set('services.paypal', ['environment' => 'live', 'client_id' => 'old', 'client_secret' => 'old']);
        $this->payPal(['is_active' => true, 'mode' => 'live', 'credentials' => 'broken']);
        $this->assertSame([], $this->offered('production'));

        // A new one starts in test mode and switched off.
        $this->deleteJson("/api/v1/admin/deleteGateway/{$id}")->assertOk();
        $this->postJson('/api/v1/admin/addGateway', ['provider_code' => 'paypal', 'display_name' => 'PayPal'])->assertCreated();
        $this->assertDatabaseHas('payment_gateways', ['provider_code' => 'paypal', 'mode' => 'test', 'is_active' => false]);
    }
}
