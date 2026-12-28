<?php

namespace App\Support;

use App\Models\Product;
use Illuminate\Support\Collection;

/** What the customer had on screen when pressing "Place order". Anything else is shown first, never ordered quietly. */
class ReviewedBasket
{
    public const RULES = [
        'checkout_key' => 'nullable|string|min:8|max:64',
        'reviewed' => 'nullable|array|max:200',
        'reviewed.*.product_id' => 'nullable|integer',
        'reviewed.*.color' => 'nullable|string|max:40',
        'reviewed.*.quantity' => 'required|integer|min:1',
        'reviewed.*.price_tzs' => 'nullable|numeric',
        'reviewed_total_tzs' => 'nullable|numeric|min:0',
    ];

    /** The same decision about the same basket gives the same key; another basket is another decision. */
    public static function key(array $data): ?string
    {
        if (empty($data['checkout_key'])) {
            return null;
        }
        $lines = collect($data['items'] ?? $data['reviewed'] ?? [])->map(fn ($line) => self::id($line).'|'.$line['quantity'])->sort()->values()->all();

        return hash('sha256', json_encode([$data['checkout_key'], $lines, $data['quote_id'] ?? null, strtoupper($data['coupon_code'] ?? '')]));
    }

    /** @return list<string> what is different now, in the customer's words */
    public static function changes(?array $reviewed, Collection $items): array
    {
        if ($reviewed === null) {
            return [];
        }
        $seen = collect($reviewed)->keyBy(fn ($line) => self::id($line));
        $now = $items->keyBy(fn ($line) => self::id((array) $line));
        $changes = [];
        foreach ($seen->diffKeys($now) as $line) {
            $name = Product::withTrashed()->whereKey($line['product_id'] ?? 0)->value('name') ?? 'A product';
            $changes[] = ProductColors::label($name, $line['color'] ?? '').' is no longer in your order.';
        }
        foreach ($now as $id => $line) {
            $before = $seen[$id] ?? null;
            if ($before === null) {
                $changes[] = $line->product_name.' was added to your order.';

                continue;
            }
            if ((int) $before['quantity'] !== (int) $line->quantity) {
                $changes[] = $line->product_name.': '.number_format((int) $line->quantity).' pieces now, not '.number_format((int) $before['quantity']).'.';
            }
            if (isset($before['price_tzs']) && $line->price_tzs > 0 && abs((float) $before['price_tzs'] - (float) $line->price_tzs) >= 1) {
                $changes[] = $line->product_name.' costs TZS '.number_format((float) $line->price_tzs).' now, not TZS '.number_format((float) $before['price_tzs']).'.';
            }
        }

        return $changes;
    }

    private static function id(array $line): string
    {
        return ($line['product_id'] ?? '').'|'.mb_strtolower($line['color'] ?? '');
    }
}
