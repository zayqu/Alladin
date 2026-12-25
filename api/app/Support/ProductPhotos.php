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
}
