<?php

namespace App\Support;

use App\Models\CartItem;
use App\Models\Payment;

/** An ordered cart line leaves the cart, once. What was added later stays, and "Buy now" never touches the cart. */
class OrderedCartLines
{
    private const KEY = 'cart_item_ids';

    /** @return array<string, list<int>> to keep with the payment until the order is certain */
    public static function remember(iterable $ids): array
    {
        return [self::KEY => collect($ids)->filter()->values()->all()];
    }

    public static function remove(?Payment $payment): void
    {
        $ids = $payment?->raw_payload[self::KEY] ?? [];
        if ($ids === []) {
            return;
        }

        CartItem::whereIn('id', $ids)->delete();
        // A line added again gets its old number back: it must not disappear a second time.
        $payment->update(['raw_payload' => array_merge($payment->raw_payload, [self::KEY => []])]);
    }
}
