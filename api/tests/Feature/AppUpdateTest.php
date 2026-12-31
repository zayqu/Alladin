<?php

namespace Tests\Feature;

use App\Models\StoreSetting;
use App\Models\User;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/** "A new version is ready": the numbers from the admin reach the app, and old apps get it as a popup. */
class AppUpdateTest extends TestCase
{
    use RefreshDatabase;

    private const POPUP = '/api/v1/getBannersPublic?placement=popup';

    private const OLD_ANDROID = ['User-Agent' => 'okhttp/4.12.0'];

    private const OLD_IPHONE = ['User-Agent' => 'Alladin/26 CFNetwork/1490.0.4 Darwin/23.2.0'];

    public function test_nobody_is_asked_until_the_version_is_filled(): void
    {
        $this->getJson('/api/v1/getStoreThemePublic')->assertOk()->assertJsonPath('theme.android_app_version', null);
        // The old store apps cannot place orders, so they are sent to the website until the new app is there.
        config(['app.storefront_url' => 'https://shop.test']);
        foreach ([self::OLD_ANDROID, self::OLD_IPHONE] as $app) {
            $this->getJson(self::POPUP, $app)->assertOk()->assertJsonCount(1, 'banners')->assertJsonPath('banners.0.link_url', 'https://shop.test');
        }
        $this->getJson(self::POPUP, self::OLD_ANDROID + ['X-App-Version' => '1.1.0'])->assertJsonCount(0, 'banners');
    }

    public function test_an_old_app_that_only_knows_pesapal_is_told_where_to_order(): void
    {
        config(['app.storefront_url' => 'https://shop.test']);
        $this->seed(RoleSeeder::class);
        Sanctum::actingAs(User::factory()->create());
        $answer = $this->postJson('/api/v1/checkout', ['payment_method' => 'pesapal'])->assertStatus(422)->assertJsonPath('code', 'app_too_old');
        $this->assertStringContainsString('Please order at shop.test and', $answer->json('error'));
        $this->assertDatabaseCount('orders', 0);
    }

    public function test_apps_from_before_the_message_get_a_popup_with_the_store_link(): void
    {
        StoreSetting::current()->update(['android_app_version' => '1.1.0']);

        $this->getJson('/api/v1/getStoreThemePublic')->assertJsonPath('theme.android_app_version', '1.1.0');
        $this->getJson(self::POPUP, self::OLD_ANDROID)->assertJsonCount(1, 'banners')
            ->assertJsonPath('banners.0.id', 'app-update-1.1.0')
            ->assertJsonPath('banners.0.link_url', 'https://play.google.com/store/apps/details?id=com.alladinevents.app');

        // The iPhone app is not in its store yet; a new app shows its own message; the website and other places get nothing.
        $this->getJson(self::POPUP, self::OLD_IPHONE)->assertJsonPath('banners.0.id', 'old-app-order-on-website');
        $this->getJson(self::POPUP, self::OLD_ANDROID + ['X-App-Version' => '1.1.0'])->assertJsonCount(0, 'banners');
        $this->getJson(self::POPUP, ['User-Agent' => 'Mozilla/5.0 (Linux; Android 14)'])->assertJsonCount(0, 'banners');
        $this->getJson('/api/v1/getBannersPublic?placement=home_hero', self::OLD_ANDROID)->assertJsonCount(0, 'banners');
    }
}
