<?php

namespace App\Support;

use App\Models\CartItem;
use App\Models\StoreSetting;
use Illuminate\Support\Carbon;

/**
 * The price of one piece: whole shillings, because that is what is paid. The currency on screen never changes it;
 * every other currency is an estimate made from these shillings (`shared/productPriceMath.js` counts the same way).
 *
 * Exchange rates move daily, but the shilling price a customer put in the cart stays the same
 * for the number of days set in the admin. A price changed by the store itself applies at once.
 */
class CartPrice
{
    private int $days;

    public function __construct()
    {
        $this->days = (int) (StoreSetting::query()->value('price_lock_days') ?? 7);
    }

    /** @param  object  $line  a product's price and currency_code; a saved cart line also has an id and its locked price */
    public function tzs(object $line): ?float
    {
        $rate = MoneyConverter::rateToTzs($line->currency_code ?? 'TZS');
        $today = $rate > 0 ? round((float) $line->price * $rate) : null;
        if ($this->days < 1 || $today === null || empty($line->id)) {
            return $today;
        }

        $basis = (float) $line->price.' '.strtoupper($line->currency_code ?? 'TZS');
        if ($line->locked_price_tzs !== null && $line->locked_basis === $basis && Carbon::parse($line->locked_at)->addDays($this->days)->isFuture()) {
            return round((float) $line->locked_price_tzs);
        }

        CartItem::whereKey($line->id)->update(['locked_price_tzs' => $today, 'locked_basis' => $basis, 'locked_at' => now()]);

        return $today;
    }
}
