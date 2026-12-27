<?php

namespace App\Support;

use Illuminate\Support\Facades\DB;

class ProductPhotos
{
    /**
     * Main photo address of each product: the one marked primary, or else the first in the gallery.
     *
     * @return array<int, string>
     */
    public static function main(iterable $productIds): array
    {
        return DB::table('product_images')
            ->whereIn('product_id', collect($productIds)->unique()->values())
            ->whereNull('deleted_at')
            ->orderByDesc('is_primary')
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get(['product_id', 'image_url', 'path'])
            ->unique('product_id')
            ->mapWithKeys(fn ($photo) => [(int) $photo->product_id => PublicMediaUrl::resolve($photo->image_url ?: $photo->path)])
            ->all();
    }

    /** @return array<int, string> the shop photo of the product each quote is about, if it is one of ours */
    public static function ofQuotes(iterable $quoteIds): array
    {
        $products = DB::table('quotes')->whereIn('id', collect($quoteIds)->filter()->unique()->values())->whereNotNull('product_id')->pluck('product_id', 'id');
        $main = self::main($products);

        return $products->map(fn ($id) => $main[$id] ?? null)->filter()->all();
    }

    /**
     * Puts each cart or order line's photo on it: the chosen colour's, or else the product's main one.
     *
     * @param  iterable<object>  $lines  with product_id and color
     */
    public static function onLines(iterable $lines, string ...$fields): void
    {
        $lines = collect($lines);
        $main = self::main($lines->pluck('product_id')->filter());
        $quoted = self::ofQuotes($lines->map(fn ($line) => $line->quote_id ?? null));
        $colored = DB::table('product_images')
            ->whereIn('product_id', $lines->filter(fn ($line) => filled($line->color))->pluck('product_id')->unique()->values())
            ->whereNull('deleted_at')
            ->whereNotNull('color')
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get(['product_id', 'color', 'image_url', 'path'])
            ->unique(fn ($photo) => $photo->product_id.'|'.$photo->color)
            ->keyBy(fn ($photo) => $photo->product_id.'|'.$photo->color);

        foreach ($lines as $line) {
            $photo = $colored[$line->product_id.'|'.$line->color] ?? null;
            $url = $photo ? PublicMediaUrl::resolve($photo->image_url ?: $photo->path) : ($main[$line->product_id] ?? $quoted[$line->quote_id ?? 0] ?? null);
            foreach ($fields as $field) {
                $line->$field = $url;
            }
        }
    }
}
