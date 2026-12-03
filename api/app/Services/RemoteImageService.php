<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class RemoteImageService
{
    public const DEFAULT_MAX_KB = 200;

    public const MAX_DOWNLOAD_KB = 10240;

    public const MAX_DIMENSION = 1600;

    public const HTTP_TIMEOUT_SECONDS = 60;

    public const HTTP_CONNECT_TIMEOUT_SECONDS = 30;

    public const HTTP_RETRY_TIMES = 3;

    public const HTTP_RETRY_DELAY_MS = 1500;

    private ?string $lastFailureReason = null;

    public function __construct(
        private readonly int $maxOutputKb = self::DEFAULT_MAX_KB,
    ) {}

    public function lastFailureReason(): ?string
    {
        return $this->lastFailureReason;
    }

    /**
     * Download a remote image, compress it, and store it on the public disk.
     *
     * @return array{path: string, url: string, bytes: int}|null
     */
    public function downloadCompressAndStore(string $url, string $folder = 'products', bool $preserveWebp = false): ?array
    {
        $url = trim($url);
        $this->lastFailureReason = null;

        if ($url === '' || ! filter_var($url, FILTER_VALIDATE_URL)) {
            $this->lastFailureReason = 'Invalid image URL';

            return null;
        }

        try {
            $response = Http::timeout(self::HTTP_TIMEOUT_SECONDS)
                ->connectTimeout(self::HTTP_CONNECT_TIMEOUT_SECONDS)
                ->retry(self::HTTP_RETRY_TIMES, self::HTTP_RETRY_DELAY_MS, throw: false)
                ->withHeaders(['User-Agent' => 'Alladin-Product-Import/1.0'])
                ->get($url);

            if (! $response->successful()) {
                $this->lastFailureReason = 'Image server returned HTTP '.$response->status();

                return null;
            }

            $binary = $response->body();
            if ($binary === '') {
                $this->lastFailureReason = 'Image download returned an empty file';

                return null;
            }

            if (strlen($binary) > self::MAX_DOWNLOAD_KB * 1024) {
                $this->lastFailureReason = 'Image is larger than '.self::MAX_DOWNLOAD_KB.' KB';

                return null;
            }

            $optimized = $this->compressImage($binary, $this->maxOutputKb, $preserveWebp);
            if ($optimized === null) {
                $this->lastFailureReason = 'Could not compress the downloaded image';

                return null;
            }

            $extension = $optimized['extension'];
            $filename = Str::uuid().'.'.$extension;
            $path = trim($folder, '/').'/'.$filename;

            Storage::disk('public')->put($path, $optimized['binary']);

            return [
                'path' => $path,
                'url' => Storage::disk('public')->url($path),
                'bytes' => strlen($optimized['binary']),
            ];
        } catch (\Throwable $e) {
            $this->lastFailureReason = $e->getMessage();
            Log::warning('RemoteImageService: failed to import '.$url.' — '.$e->getMessage());

            return null;
        }
    }

    /**
     * @return array{binary: string, extension: string}|null
     */
    private function compressImage(string $binary, int $maxKb, bool $preferWebp = false): ?array
    {
        if (! function_exists('imagecreatefromstring')) {
            return null;
        }

        $image = @imagecreatefromstring($binary);
        if ($image === false) {
            return null;
        }

        $width = imagesx($image);
        $height = imagesy($image);
        if ($width < 1 || $height < 1) {
            imagedestroy($image);

            return null;
        }

        $hasAlpha = $this->imageHasAlpha($image);
        $working = $image;

        if (max($width, $height) > self::MAX_DIMENSION) {
            $resized = $this->resizeImage($image, self::MAX_DIMENSION);
            if ($resized !== false) {
                if ($working !== $image) {
                    imagedestroy($working);
                }
                $working = $resized;
            }
        }

        $targetBytes = max(32, $maxKb) * 1024;

        if ($preferWebp && function_exists('imagewebp')) {
            $webp = $this->encodeWebpUnderSize($working, $targetBytes);
            if ($webp !== null) {
                if ($working !== $image) {
                    imagedestroy($working);
                }
                imagedestroy($image);

                return $webp;
            }
        }

        $result = $hasAlpha
            ? $this->encodePngUnderSize($working, $targetBytes)
            : $this->encodeJpegUnderSize($working, $targetBytes);

        if ($working !== $image) {
            imagedestroy($working);
        }
        imagedestroy($image);

        return $result;
    }

    private function imageHasAlpha(\GdImage $image): bool
    {
        $width = imagesx($image);
        $height = imagesy($image);

        for ($x = 0; $x < min($width, 20); $x++) {
            for ($y = 0; $y < min($height, 20); $y++) {
                $rgba = imagecolorat($image, $x, $y);
                $alpha = ($rgba & 0x7F000000) >> 24;
                if ($alpha > 0) {
                    return true;
                }
            }
        }

        return false;
    }

    private function resizeImage(\GdImage $image, int $maxDimension): \GdImage|false
    {
        $width = imagesx($image);
        $height = imagesy($image);
        $scale = $maxDimension / max($width, $height);
        $newWidth = max(1, (int) round($width * $scale));
        $newHeight = max(1, (int) round($height * $scale));

        $resized = imagecreatetruecolor($newWidth, $newHeight);
        if ($resized === false) {
            return false;
        }

        imagealphablending($resized, false);
        imagesavealpha($resized, true);
        imagecopyresampled($resized, $image, 0, 0, 0, 0, $newWidth, $newHeight, $width, $height);

        return $resized;
    }

    /**
     * @return array{binary: string, extension: string}|null
     */
    private function encodeJpegUnderSize(\GdImage $image, int $targetBytes): ?array
    {
        $flat = imagecreatetruecolor(imagesx($image), imagesy($image));
        if ($flat === false) {
            return null;
        }

        $white = imagecolorallocate($flat, 255, 255, 255);
        imagefill($flat, 0, 0, $white);
        imagecopy($flat, $image, 0, 0, 0, 0, imagesx($image), imagesy($image));

        $best = null;
        $low = 35;
        $high = 92;

        while ($low <= $high) {
            $quality = intdiv($low + $high, 2);
            $binary = $this->captureJpeg($flat, $quality);
            if ($binary === null) {
                break;
            }

            $best = $binary;
            if (strlen($binary) <= $targetBytes) {
                imagedestroy($flat);

                return ['binary' => $binary, 'extension' => 'jpg'];
            }

            $high = $quality - 1;
        }

        imagedestroy($flat);

        if ($best === null) {
            return null;
        }

        return ['binary' => $best, 'extension' => 'jpg'];
    }

    /**
     * @return array{binary: string, extension: string}|null
     */
    private function encodePngUnderSize(\GdImage $image, int $targetBytes): ?array
    {
        $binary = $this->capturePng($image, 6);
        if ($binary === null) {
            return null;
        }

        if (strlen($binary) <= $targetBytes) {
            return ['binary' => $binary, 'extension' => 'png'];
        }

        $best = $binary;
        for ($level = 7; $level <= 9; $level++) {
            $candidate = $this->capturePng($image, $level);
            if ($candidate === null) {
                continue;
            }
            $best = $candidate;
            if (strlen($candidate) <= $targetBytes) {
                return ['binary' => $candidate, 'extension' => 'png'];
            }
        }

        return ['binary' => $best, 'extension' => 'png'];
    }

    private function captureJpeg(\GdImage $image, int $quality): ?string
    {
        ob_start();
        $ok = imagejpeg($image, null, $quality);
        $binary = ob_get_clean();

        return $ok ? $binary : null;
    }

    private function capturePng(\GdImage $image, int $compression): ?string
    {
        ob_start();
        $ok = imagepng($image, null, $compression);
        $binary = ob_get_clean();

        return $ok ? $binary : null;
    }

    /**
     * @return array{binary: string, extension: string}|null
     */
    private function encodeWebpUnderSize(\GdImage $image, int $targetBytes): ?array
    {
        $best = null;
        $low = 40;
        $high = 92;

        while ($low <= $high) {
            $quality = intdiv($low + $high, 2);
            $binary = $this->captureWebp($image, $quality);
            if ($binary === null) {
                break;
            }

            $best = $binary;
            if (strlen($binary) <= $targetBytes) {
                return ['binary' => $binary, 'extension' => 'webp'];
            }

            $high = $quality - 1;
        }

        if ($best === null) {
            return null;
        }

        return ['binary' => $best, 'extension' => 'webp'];
    }

    private function captureWebp(\GdImage $image, int $quality): ?string
    {
        ob_start();
        $ok = imagewebp($image, null, $quality);
        $binary = ob_get_clean();

        return $ok ? $binary : null;
    }
}
