<?php

namespace App\Support;

final class ImageUploadRules
{
    /** Allowed image mime types including WebP for lightweight uploads. */
    public const MIMES = 'jpeg,jpg,png,gif,webp,bmp,svg';

    public const MAX_KB = 5120;

    public const PRODUCT_MAX_KB = 2048;

    /**
     * @return array<string, mixed>
     */
    public static function imageField(string $field = 'image', bool $required = true, ?int $maxKb = null): array
    {
        $rules = ['file', 'mimes:'.self::MIMES, 'max:'.($maxKb ?? self::MAX_KB)];
        if ($required) {
            array_unshift($rules, 'required');
        }

        return [$field => $rules];
    }

    /**
     * @return array<string, mixed>
     */
    public static function productImageField(string $field = 'image', bool $required = true): array
    {
        return self::imageField($field, $required, self::PRODUCT_MAX_KB);
    }
}
