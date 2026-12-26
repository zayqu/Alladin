<?php

namespace App\Support;

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/** Colours of a product: the names on its photos, in gallery order. */
class ProductColors
{
    /** @return list<string> */
    public static function of(int $productId): array
    {
        return DB::table('product_images')
            ->where('product_id', $productId)
            ->whereNull('deleted_at')
            ->whereNotNull('color')
            ->orderBy('sort_order')
            ->orderBy('id')
            ->pluck('color')
            ->unique(fn (string $color) => Str::lower($color))
            ->values()
            ->all();
    }

    /** The product's own spelling of this colour, or null when it does not come in it. */
    public static function match(int $productId, ?string $color): ?string
    {
        return collect(self::of($productId))->first(fn (string $c) => Str::lower($c) === Str::lower(Str::squish((string) $color)));
    }

    /** The colour goes into the name, so every cart, order, email and older app version shows it. */
    public static function label(string $name, ?string $color): string
    {
        return filled($color) ? Str::limit($name, 145, '…').' ('.$color.')' : $name;
    }
}
