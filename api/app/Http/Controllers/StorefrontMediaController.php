<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\Response;

class StorefrontMediaController extends Controller
{
    private const HEAVY_BYTES = 150_000;

    private const MAX_WIDTH = 1000;

    /** Smaller copies a page may ask for with ?w=. A fixed list, so nobody can fill the disk with sizes. */
    private const WIDTHS = [180, 360, 540, 1000];

    private const MAX_PIXELS = 12_000_000;

    /** Serve uploaded public-disk files when direct /storage/ access is blocked on the host. */
    public function show(Request $request, string $path): Response
    {
        $path = ltrim(str_replace(['..', '\\'], '', $path), '/');

        if ($path === '' || ! Storage::disk('public')->exists($path)) {
            abort(404);
        }

        $headers = ['Cache-Control' => 'public, max-age=604800', 'X-Content-Type-Options' => 'nosniff', 'Content-Security-Policy' => "default-src 'none'; style-src 'unsafe-inline'; sandbox"];

        return Storage::disk('public')->response($this->lightVersion($path, (int) $request->query('w')) ?? $path, null, $headers);
    }

    /** Large photos are too heavy for mobile data: serve a smaller copy, made once and reused. */
    private function lightVersion(string $path, int $wanted): ?string
    {
        $disk = Storage::disk('public');
        $sized = in_array($wanted, self::WIDTHS, true);
        if (! preg_match('/\.(png|jpe?g|webp)$/i', $path) || (! $sized && $disk->size($path) < self::HEAVY_BYTES) || ! function_exists('imagewebp')) {
            return null;
        }

        $limit = $sized ? $wanted : self::MAX_WIDTH;
        $light = 'light/'.sha1($path.'|'.$disk->lastModified($path).($sized ? '|'.$limit : '')).'.webp';
        if ($disk->exists($light)) {
            return $light;
        }

        try {
            [$width, $height] = getimagesize($disk->path($path)) ?: [0, 0];
            if ($width < 1 || $width * $height > self::MAX_PIXELS || ($width <= $limit && $disk->size($path) < self::HEAVY_BYTES)) {
                return null;
            }

            $image = imagecreatefromstring($disk->get($path));
            if (! imageistruecolor($image)) {
                imagepalettetotruecolor($image);
            }
            if ($width > $limit) {
                $image = imagescale($image, $limit);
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
