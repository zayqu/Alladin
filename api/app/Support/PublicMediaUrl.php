<?php

namespace App\Support;

class PublicMediaUrl
{
    public static function resolve(?string $path): ?string
    {
        if ($path === null || $path === '') {
            return null;
        }

        if (self::isExternalUrl($path)) {
            return $path;
        }

        $relative = self::extractStorageRelativePath($path);
        if ($relative !== null) {
            return self::buildApiMediaUrl($relative);
        }

        return self::buildApiMediaUrl(ltrim($path, '/'));
    }

    private static function isExternalUrl(string $path): bool
    {
        if (! str_starts_with($path, 'http://') && ! str_starts_with($path, 'https://')) {
            return false;
        }

        return ! str_contains($path, '/storage/') && ! str_contains($path, '/api/v1/media/');
    }

    private static function extractStorageRelativePath(string $path): ?string
    {
        if (preg_match('#/storage/(.+)$#', $path, $matches)) {
            return $matches[1];
        }

        if (preg_match('#/api/v1/media/(.+)$#', $path, $matches)) {
            return $matches[1];
        }

        if (! str_contains($path, '://') && ! str_starts_with($path, '/')) {
            return ltrim($path, '/');
        }

        return null;
    }

    private static function buildApiMediaUrl(string $relativePath): string
    {
        $base = rtrim((string) config('app.url'), '/');
        $relative = ltrim($relativePath, '/');

        return "{$base}/api/v1/media/{$relative}";
    }
}
