<?php

namespace Tests\Feature;

use App\Models\Currency;
use App\Models\StoreSetting;
use App\Models\User;
use App\Services\ExchangeRates;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Mail;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class DailyRatesTest extends TestCase
{
    use RefreshDatabase;

    private array $feed = ['tzs' => 2800, 'usd' => 1, 'eur' => 0.9, 'kes' => 130, 'cny' => 7];

    protected function setUp(): void
    {
        parent::setUp();
        foreach (['TZS' => 1, 'USD' => 2780, 'CNY' => 360] as $code => $rate) {
            Currency::updateOrCreate(['code' => $code], ['name' => $code, 'symbol' => $code, 'rate_to_tzs' => $rate, 'auto_rate' => $code !== 'CNY']);
        }
        Http::fake(['cdn.jsdelivr.net/*' => fn () => $this->feed ? Http::response(['date' => '2026-12-25', 'usd' => $this->feed]) : Http::response('busy', 503), '*' => Http::response('busy', 503)]);
    }

    private function rate(string $code): float
    {
        return round((float) Currency::firstWhere('code', $code)->rate_to_tzs, 2);
    }

    public function test_every_country_gets_its_own_currency_from_one_feed(): void
    {
        $this->artisan('currencies:add-world')->assertSuccessful();
        // An ordinary shop visit starts the update, but only once in a while.
        $this->getJson('/api/v1/getActiveCurrencies?timezone=Africa/Nairobi')->assertOk()->assertJsonPath('local', ['country' => 'KE', 'currency' => 'KES']);
        $sent = count(Http::recorded());
        $this->getJson('/api/v1/getActiveCurrencies?timezone=Europe/Zurich')->assertJsonPath('local.currency', 'CHF');
        Http::assertSentCount($sent);

        $this->assertSame(2828.0, $this->rate('USD'), '2800 plus the 1% margin');
        $this->assertSame(round(2828 / 130, 2), $this->rate('KES'));
        $this->assertSame(360.0, $this->rate('CNY'), 'set by the admin');
        $this->assertSame(1.0, $this->rate('TZS'));
    }

    public function test_a_sudden_jump_is_held_reported_once_and_used_when_it_stays(): void
    {
        Mail::shouldReceive('mailer')->twice()->andReturnSelf();
        Mail::shouldReceive('raw')->twice();
        $role = DB::table('roles')->insertGetId(['name' => 'admin']);
        User::create(['name' => 'A', 'email' => 'boss@example.com', 'password' => 'secret123', 'role_id' => $role]);
        $rates = app(ExchangeRates::class);
        $rates->addWorldCurrencies();
        $rates->refresh();

        // The euro alone jumps: only the euro waits.
        $this->feed['eur'] = 0.8;
        $this->feed['kes'] = 131;
        $this->assertSame(['EUR'], $rates->refresh()['held']);
        $this->assertSame(round(2828 / 0.9, 2), $this->rate('EUR'));
        $this->assertSame(round(2828 / 131, 2), $this->rate('KES'));
        $rates->refresh(); // no second email for the same jump

        $this->travel(21)->hours();
        $this->assertSame([], $rates->refresh()['held']);
        $this->assertSame(round(2828 / 0.8, 2), $this->rate('EUR'));

        // The shilling jumps: nothing moves until it is confirmed or accepted.
        $this->feed['tzs'] = 3200;
        $this->assertSame(['TZS'], $rates->refresh()['held']);
        $this->assertSame(2828.0, $this->rate('USD'));
        Sanctum::actingAs(User::firstWhere('email', 'boss@example.com'));
        $this->mock(\App\Services\AdminPermissionService::class, fn ($m) => $m->shouldReceive('userCan')->andReturnTrue());
        $this->postJson('/api/v1/admin/refreshRates')->assertOk();
        $this->assertSame(3232.0, $this->rate('USD'));

        // The margin is the store's own choice, so changing it is never held back.
        $this->putJson('/api/v1/admin/updateStoreSettings', ['shilling_buffer_percent' => 5])->assertOk();
        $this->assertSame(3360.0, $this->rate('USD'));
        $this->assertSame('5', (string) StoreSetting::current()->shilling_buffer_percent);

        $this->feed = [];
        $this->postJson('/api/v1/admin/refreshRates')->assertStatus(502);
        $this->assertSame(3360.0, $this->rate('USD'));
    }
}
