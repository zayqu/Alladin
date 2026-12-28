<?php

namespace App\Support;

use App\Models\CartItem;
use App\Models\Payment;

/** Ordered pieces leave the cart, once. What was added later stays, also on the same line, and "Buy now" never touches the cart. */
class OrderedCartLines
{
    private const KEY = 'cart_lines';

    /** @return array<string, array<int, int>> cart line => pieces, to keep with the payment until the order is certain */
    public static function remember(iterable $lines): array
    {
        return [self::KEY => collect($lines)->filter(fn ($line) => ! empty($line->id))->mapWithKeys(fn ($line) => [$line->id => (int) $line->quantity])->all()];
    }

    public static function remove(?Payment $payment): void
    {
        $ordered = $payment?->raw_payload[self::KEY] ?? [];
        // Orders from before 28 December 2026 remember only the line.
        foreach ($payment?->raw_payload['cart_item_ids'] ?? [] as $id) {
            $ordered[$id] = PHP_INT_MAX;
        }
        if ($ordered === []) {
            return;
        }

        foreach (CartItem::whereIn('id', array_keys($ordered))->get() as $line) {
            $left = $line->quantity - $ordered[$line->id];
            $left > 0 ? $line->update(['quantity' => $left]) : $line->delete();
        }
        // A line added again gets its old number back: it must not disappear a second time.
        $payment->update(['raw_payload' => array_merge($payment->raw_payload, [self::KEY => [], 'cart_item_ids' => []])]);
    }
}
