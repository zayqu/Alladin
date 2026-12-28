<?php

namespace Tests\Feature;

use Database\Seeders\AdminUserSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Defer\DeferredCallbackCollection;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
use Tests\TestCase;

class ErrorAlertTest extends TestCase
{
    use RefreshDatabase;

    public function test_a_jump_in_errors_is_told_once_and_without_customer_data(): void
    {
        $this->seed([RoleSeeder::class, AdminUserSeeder::class]);
        config(['app.error_alert_store' => 'array']);
        Cache::store('array')->flush();
        $this->travelTo(now()->startOfHour());
        $sent = fn () => app('mailer')->getSymfonyTransport()->messages();
        $error = fn (int $times) => collect(range(1, $times))->each(fn () => Log::error("Checkout error: asha@x.test +255 712 345 678\nSELECT"));

        Log::warning('Only a warning');
        $error(4);
        $this->app[DeferredCallbackCollection::class]->invoke();
        $this->assertCount(0, $sent());
        $error(8);
        $this->app[DeferredCallbackCollection::class]->invoke();
        $this->assertCount(1, $sent());
        $mail = $sent()->last()->toString();
        $this->assertStringContainsString('admin@alladin.store', $mail);
        $this->assertStringContainsString('Checkout error: (email) (number)', $mail);
        $this->assertStringNotContainsString('asha@x.test', $mail);

        $this->travel(4)->hours();
        $error(5);
        $this->app[DeferredCallbackCollection::class]->invoke();
        $this->assertCount(2, $sent());
    }
}
