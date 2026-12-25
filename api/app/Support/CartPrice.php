<?php

namespace App\Support;

use App\Models\CartItem;
use App\Models\StoreSetting;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

/**
 * Exchange rates move daily, but the shilling price a customer put in the cart stays the same
 * for the number of days set in the admin. A price changed by the store itself applies at once.
 */
class CartPrice
{
    private int $days;

    public function __construct(private readonly bool $inShillings)
    {
        $this->days = (int) (StoreSetting::query()->value('price_lock_days') ?? 7);
    }

    public static function forCurrency(?int $currencyId): self
    {
        // The other currencies already show the product's own price, or its value at today's rate.
        return new self($currencyId !== null && DB::table('currencies')->where('id', $currencyId)->value('code') === 'TZS');
    }

    /** @param  object  $line  a cart_items row joined with the product's price and currency_code */
    public function tzs(object $line): ?float
    {
        $today = MoneyConverter::toTzs((float) $line->price, $line->currency_code ?? 'TZS');
        if (! $this->inShillings || $this->days < 1 || $today === null) {
            return $today;
        }

        $basis = (float) $line->price.' '.strtoupper($line->currency_code ?? 'TZS');
        if ($line->locked_price_tzs !== null && $line->locked_basis === $basis && Carbon::parse($line->locked_at)->addDays($this->days)->isFuture()) {
            return (float) $line->locked_price_tzs;
        }

        CartItem::whereKey($line->id)->update(['locked_price_tzs' => $today, 'locked_basis' => $basis, 'locked_at' => now()]);

        return $today;
    }
}
