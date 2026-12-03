<?php

namespace App\Support;

final class ProductImageSource
{
    public const TYPE_URL = 'url';

    public const TYPE_UPLOAD = 'upload';

    public static function type(?string $path): string
    {
        return $path !== null && trim($path) !== ''
            ? self::TYPE_UPLOAD
            : self::TYPE_URL;
    }
}
