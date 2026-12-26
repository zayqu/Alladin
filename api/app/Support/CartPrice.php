<?php

namespace App\Support;

use App\Models\CartItem;
use App\Models\StoreSetting;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

/**
 * The price of one piece, in shillings.
 *
 * It is rounded the way the customer sees it (whole shillings, cents for dollars), so every total is
 * exactly the price shown times the quantity, however the colours are mixed.
 *
 * Exchange rates move daily, but the shilling price a customer put in the cart stays the same
 * for the number of days set in the admin. A price changed by the store itself applies at once.
 */
class CartPrice
{
    private int $days;

    private function __construct(private readonly ?string $code, private readonly int $decimals)
    {
        $this->days = (int) (StoreSetting::query()->value('price_lock_days') ?? 7);
    }

    public static function forCurrency(?int $currencyId): self
    {
        $currency = $currencyId === null ? null : DB::table('currencies')->where('id', $currencyId)->first(['code', 'decimal_places']);

        return new self($currency ? strtoupper($currency->code) : null, (int) ($currency->decimal_places ?? 0));
    }

    /** @param  object  $line  a product's price and currency_code; a saved cart line also has an id and its locked price */
    public function tzs(object $line): ?float
    {
        $today = MoneyConverter::toTzs((float) $line->price, $line->currency_code ?? 'TZS');
        // The other currencies already show the product's own price, or its value at today's rate.
        if ($this->code !== 'TZS' || $this->days < 1 || $today === null || empty($line->id)) {
            return $this->asShown($today);
        }

        $basis = (float) $line->price.' '.strtoupper($line->currency_code ?? 'TZS');
        if ($line->locked_price_tzs !== null && $line->locked_basis === $basis && Carbon::parse($line->locked_at)->addDays($this->days)->isFuture()) {
            return $this->asShown((float) $line->locked_price_tzs);
        }

        CartItem::whereKey($line->id)->update(['locked_price_tzs' => $today, 'locked_basis' => $basis, 'locked_at' => now()]);

        return $this->asShown($today);
    }

    private function asShown(?float $tzs): ?float
    {
        $rate = $this->code === null ? null : MoneyConverter::rateToTzs($this->code);

        return $tzs === null || ! $rate ? $tzs : round(round($tzs / $rate, $this->decimals) * $rate, 2);
    }
}
