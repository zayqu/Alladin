<?php

namespace App\Services;

use App\Models\ProductImage;
use App\Support\ProductImageSource;
use App\Support\ProductImageUrls;
use App\Support\PublicMediaUrl;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

class ProductImageAttachmentService
{
    /**
     * @param  array<int, string>  $urls
     * @return array{
     *   added: int,
     *   skipped: int,
     *   warnings: array<int, array{url: string, message: string}>,
     *   images: array<int, ProductImage>
     * }
     */
    public function attachUrls(int $productId, array $urls, bool $replaceExisting = false): array
    {
        if ($replaceExisting) {
            ProductImage::query()
                ->where('product_id', $productId)
                ->whereNull('deleted_at')
                ->get()
                ->each(function (ProductImage $image) {
                    if ($image->path && Storage::disk('public')->exists($image->path)) {
                        Storage::disk('public')->delete($image->path);
                    }
                    $image->delete();
                });
        }

        $existingUrls = ProductImage::query()
            ->where('product_id', $productId)
            ->whereNull('deleted_at')
            ->pluck('image_url')
            ->map(fn ($url) => strtolower(trim((string) $url)))
            ->filter()
            ->all();

        $hasPrimary = ProductImage::query()
            ->where('product_id', $productId)
            ->whereNull('deleted_at')
            ->where('is_primary', true)
            ->exists();

        $maxSort = (int) (DB::table('product_images')
            ->where('product_id', $productId)
            ->whereNull('deleted_at')
            ->max('sort_order') ?? -1);

        $added = 0;
        $skipped = 0;
        $warnings = [];
        $images = [];
        $sortOrder = $maxSort + 1;

        foreach ($urls as $url) {
            if (! ProductImageUrls::isValid($url)) {
                $skipped++;
                $warnings[] = [
                    'url' => $url,
                    'message' => 'Invalid image URL (must start with http:// or https://)',
                ];

                continue;
            }

            $normalized = strtolower(trim($url));
            if (in_array($normalized, $existingUrls, true)) {
                $skipped++;

                continue;
            }

            $isPrimary = ! $hasPrimary && $added === 0;

            $image = ProductImage::create([
                'product_id' => $productId,
                'path' => '',
                'image_url' => $url,
                'sort_order' => $sortOrder,
                'is_primary' => $isPrimary,
            ]);

            $existingUrls[] = $normalized;
            if ($isPrimary) {
                $hasPrimary = true;
            }

            $images[] = $this->presentImage($image);
            $added++;
            $sortOrder++;
        }

        return compact('added', 'skipped', 'warnings', 'images');
    }

    public function presentImage(ProductImage $image): ProductImage
    {
        $image->url = PublicMediaUrl::resolve($image->image_url ?: $image->path);
        $image->image_url = $image->url;
        $image->source = ProductImageSource::type($image->path);

        return $image;
    }
}
