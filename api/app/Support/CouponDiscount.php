<?php

namespace App\Support;

use App\Models\Coupon;
use Illuminate\Support\Facades\DB;

/** What a coupon takes off, by one rule for the preview and for the order. */
class CouponDiscount
{
    /**
     * Inside the order's transaction ($lock) the coupon is locked, so two people cannot take its last use.
     *
     * @return array{coupon: ?Coupon, discount: int, error: ?string} whole shillings, never more than the products cost
     */
    public static function for(string $code, float $subtotal, bool $lock = false): array
    {
        $coupon = Coupon::where('code', strtoupper(trim($code)))->where('is_active', true)->when($lock, fn ($q) => $q->lockForUpdate())->first();
        $error = match (true) {
            ! $coupon => 'Invalid or expired coupon code',
            (bool) $coupon->expires_at?->isPast() => 'This coupon has expired',
            $coupon->usage_limit && $coupon->usage_count + self::promised($coupon) >= $coupon->usage_limit => 'This coupon has reached its usage limit',
            $subtotal < (float) $coupon->minimum_order_tzs => 'Order minimum for this coupon is TZS '.number_format((float) $coupon->minimum_order_tzs),
            default => null,
        };
        if ($error) {
            return ['coupon' => null, 'discount' => 0, 'error' => $error];
        }

        $discount = (float) $coupon->value;
        if ($coupon->type === 'percentage') {
            $discount = $subtotal * min(100, $discount) / 100;
            $discount = (float) $coupon->maximum_discount_tzs > 0 ? min($discount, (float) $coupon->maximum_discount_tzs) : $discount;
        }
        $discount = (int) floor(round(max(0, min($discount, $subtotal)), 2));

        return $discount > 0 ? ['coupon' => $coupon, 'discount' => $discount, 'error' => null]
            : ['coupon' => null, 'discount' => 0, 'error' => 'This coupon takes nothing off this order'];
    }

    /** Uses kept for orders that still wait for their money. They come free again when the hold ends or the order is cancelled. */
    private static function promised(Coupon $coupon): int
    {
        return DB::table('orders')->where('coupon_id', $coupon->id)->whereNull('deleted_at')
            ->where('order_status', 'pending_payment')->where('payment_status', '!=', 'paid')->where('reserved_until', '>', now())->count();
    }
}
