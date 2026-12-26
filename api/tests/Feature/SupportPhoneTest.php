<?php

namespace Tests\Feature;

use App\Models\StoreSetting;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SupportPhoneTest extends TestCase
{
    use RefreshDatabase;

    public function test_customers_get_the_support_number_and_the_admin_can_change_it(): void
    {
        $this->getJson('/api/v1/getStoreThemePublic')->assertOk()->assertJsonPath('theme.phone', '+86 131 8746 1495')
            ->assertJsonPath('theme.android_app_url', 'https://play.google.com/store/apps/details?id=com.alladinevents.app');

        StoreSetting::current()->update(['phone' => '+86 100 0000 0000']);

        $this->getJson('/api/v1/getStoreThemePublic')->assertOk()->assertJsonPath('theme.phone', '+86 100 0000 0000');
    }

    public function test_the_update_replaces_only_the_sample_number(): void
    {
        $migration = require database_path('migrations/2026_12_26_300000_set_support_phone.php');
        $settings = StoreSetting::current();

        $settings->update(['phone' => '+255 712 000 000']);
        $migration->up();
        $this->assertSame('+86 131 8746 1495', $settings->fresh()->phone);

        $settings->update(['phone' => '+86 100 0000 0000']);
        $migration->up();
        $this->assertSame('+86 100 0000 0000', $settings->fresh()->phone);
    }
}
