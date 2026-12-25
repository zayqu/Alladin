<?php

namespace App\Services;

use App\Models\Currency;
use App\Models\StoreSetting;
use App\Support\MoneyConverter;
use App\Support\PanelRoles;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;

/**
 * One daily international feed for every currency, the shilling included. A rate that jumps more than
 * the limit set in the admin is held back and the administrators are told; if the new level is still
 * there a day later it was real and is used.
 */
class ExchangeRates
{
    /** The same free, public-domain data from two places. */
    private const FEEDS = [
        'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.min.json',
        'https://latest.currency-api.pages.dev/v1/currencies/usd.min.json',
    ];

    /** Called on ordinary shop visits; asks the feed at most once every three hours. */
    public function refreshIfDue(): void
    {
        if (Cache::add('exchange-rates-checked', true, now()->addHours(3))) {
            $this->refresh();
        }
    }

    /**
     * @param  bool  $force  the administrator accepts the new rates, whatever the jump
     * @return array{saved: int, held: list<string>}
     */
    public function refresh(bool $force = false): array
    {
        $feed = $this->read();
        if (! $feed) {
            return ['saved' => 0, 'held' => []];
        }
        [$date, $perUsd] = $feed;

        $settings = StoreSetting::current();
        $limit = max(0.1, (float) $settings->rate_jump_percent) / 100;
        $held = [];
        $news = [];
        $saved = 0;

        $currencies = Currency::all()->sortByDesc(fn (Currency $c) => $c->code === 'TZS');
        foreach ($currencies as $currency) {
            $new = $perUsd[$currency->code] ?? null;
            if (! $new || (! $currency->auto_rate && $currency->code !== 'TZS')) {
                continue;
            }

            if (! $force && $this->isSuspicious($currency, $new, $limit)) {
                $held[] = $currency->code;
                if ($currency->held_rate === null || abs($new / (float) $currency->held_rate - 1) > $limit) {
                    $news[] = $currency->code.': '.round((float) $currency->feed_rate, 4).' -> '.round($new, 4).' for 1 USD';
                    $currency->update(['held_rate' => $new, 'held_at' => now()]);
                }
                if ($currency->code === 'TZS') {
                    break; // every stored rate is counted in shillings, so nothing can move without it
                }

                continue;
            }
            $currency->update(['feed_rate' => $new, 'held_rate' => null, 'held_at' => null]);
        }

        // Keeping the shilling a little on the safe side covers small differences with the bank.
        $shillings = (float) $currencies->firstWhere('code', 'TZS')?->feed_rate * (1 + (float) $settings->shilling_buffer_percent / 100);
        foreach ($currencies as $currency) {
            if ($shillings > 0 && $currency->auto_rate && $currency->code !== 'TZS' && $currency->feed_rate > 0 && ! in_array('TZS', $held, true)) {
                $currency->update(['rate_to_tzs' => $shillings / (float) $currency->feed_rate, 'rate_date' => in_array($currency->code, $held, true) ? $currency->rate_date : $date]);
                $saved++;
            }
        }
        MoneyConverter::clearCache();
        $this->tellAdministrators($news);

        return ['saved' => $saved, 'held' => $held];
    }

    /** Adds the currency of every delivery country the feed covers. Existing currencies are left as they are. */
    public function addWorldCurrencies(): int
    {
        $feed = $this->read();
        $added = 0;
        foreach ($feed ? config('world_currencies') : [] as $code => [$name, $symbol, $decimals]) {
            if (isset($feed[1][$code]) && ! Currency::withTrashed()->where('code', $code)->exists()) {
                Currency::create([
                    'code' => $code, 'name' => $name, 'symbol' => $symbol, 'decimal_places' => $decimals,
                    'rate_to_tzs' => $feed[1]['TZS'] / $feed[1][$code], 'is_active' => true, 'is_default' => false, 'sort_order' => 100,
                ]);
                $added++;
            }
        }

        return $added;
    }

    private function isSuspicious(Currency $currency, float $new, float $limit): bool
    {
        $current = (float) $currency->feed_rate;
        if ($current <= 0 || abs($new / $current - 1) <= $limit) {
            return false;
        }

        $stillThereADayLater = $currency->held_rate !== null
            && abs($new / (float) $currency->held_rate - 1) <= $limit
            && $currency->held_at?->lte(now()->subHours(20));

        return ! $stillThereADayLater;
    }

    /** @return array{0: string, 1: array<string, float>}|null */
    private function read(): ?array
    {
        foreach (self::FEEDS as $url) {
            try {
                $json = Http::timeout(15)->get($url)->throw()->json();
                $rates = array_filter(array_change_key_case($json['usd'] ?? [], CASE_UPPER), fn ($rate) => is_numeric($rate) && $rate > 0);
                if (isset($rates['TZS'], $rates['EUR'], $json['date'])) {
                    return [$json['date'], array_map('floatval', $rates)];
                }
            } catch (\Throwable $e) {
                Log::warning('Exchange rate feed not read: '.$e->getMessage());
            }
        }

        return null;
    }

    /** @param  list<string>  $lines */
    private function tellAdministrators(array $lines): void
    {
        if (! $lines) {
            return;
        }

        Log::warning('Exchange rates held back', $lines);
        try {
            $to = DB::table('users as u')->join('roles as r', 'r.id', '=', 'u.role_id')->whereNull('u.deleted_at')
                ->where('r.name', PanelRoles::ADMINISTRATOR)->whereNotNull('u.email')->pluck('u.email')->all();
            if ($to) {
                Mail::mailer(config('mail.default') === 'log' ? 'sendmail' : null)->raw(
                    "Some exchange rates changed more than usual, so Alladin is keeping the previous rate for now:\n\n".implode("\n", array_slice($lines, 0, 20))
                    ."\n\nIf the new rate is still there tomorrow, it is used automatically. To use it now, open Settings, Store in the admin.",
                    fn ($mail) => $mail->to($to)->subject('Alladin: exchange rate held back')
                );
            }
        } catch (\Throwable $e) {
            Log::error('Could not email the administrators about held rates: '.$e->getMessage());
        }
    }
}
