<?php

namespace App\Http\Controllers;

use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\Response;

class StorefrontMediaController extends Controller
{
    private const HEAVY_BYTES = 150_000;

    private const MAX_WIDTH = 1000;

    private const MAX_PIXELS = 12_000_000;

    /** Serve uploaded public-disk files when direct /storage/ access is blocked on the host. */
    public function show(string $path): Response
    {
        $path = ltrim(str_replace(['..', '\\'], '', $path), '/');

        if ($path === '' || ! Storage::disk('public')->exists($path)) {
            abort(404);
        }

        $headers = ['Cache-Control' => 'public, max-age=604800'];

        return Storage::disk('public')->response($this->lightVersion($path) ?? $path, null, $headers);
    }

    /** Large photos are too heavy for mobile data: serve a smaller copy, made once and reused. */
    private function lightVersion(string $path): ?string
    {
        $disk = Storage::disk('public');
        if (! preg_match('/\.(png|jpe?g)$/i', $path) || $disk->size($path) < self::HEAVY_BYTES || ! function_exists('imagewebp')) {
            return null;
        }

        $light = 'light/'.sha1($path.'|'.$disk->lastModified($path)).'.webp';
        if ($disk->exists($light)) {
            return $light;
        }

        try {
            [$width, $height] = getimagesize($disk->path($path)) ?: [0, 0];
            if ($width < 1 || $width * $height > self::MAX_PIXELS) {
                return null;
            }

            $image = imagecreatefromstring($disk->get($path));
            if (! imageistruecolor($image)) {
                imagepalettetotruecolor($image);
            }
            if ($width > self::MAX_WIDTH) {
                $image = imagescale($image, self::MAX_WIDTH);
            }
            imagesavealpha($image, true);

            ob_start();
            $ok = imagewebp($image, null, 80);
            $bytes = (string) ob_get_clean();
            if (! $ok || $bytes === '' || strlen($bytes) >= $disk->size($path)) {
                return null;
            }

            return $disk->put($light, $bytes) ? $light : null;
        } catch (\Throwable $e) {
            Log::warning('Could not make a light image: '.$e->getMessage(), ['path' => $path]);

            return null;
        }
    }
}
