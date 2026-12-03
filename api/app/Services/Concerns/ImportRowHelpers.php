<?php

namespace App\Services\Concerns;

use Illuminate\Validation\ValidationException;

trait ImportRowHelpers
{
    /**
     * @param  array<string, mixed>  $row
     * @param  array<string, string>  $aliases
     * @return array<string, mixed>
     */
    protected function normalizeRow(array $row, array $aliases = []): array
    {
        $mapped = [];
        foreach ($row as $key => $value) {
            if ($key === '_row') {
                continue;
            }
            $mapped[$this->canonicalKey((string) $key, $aliases)] = $this->cleanCell($value);
        }

        return $mapped;
    }

    /**
     * @param  array<string, string>  $aliases
     */
    protected function canonicalKey(string $key, array $aliases = []): string
    {
        $k = strtolower(trim(str_replace([' ', '-'], '_', $key)));

        return $aliases[$k] ?? $k;
    }

    protected function cleanCell(mixed $value): mixed
    {
        if ($value === null) {
            return null;
        }
        if (is_string($value)) {
            $trimmed = trim($value);

            return $trimmed === '' ? null : $trimmed;
        }

        return $value;
    }

    protected function parseBool(mixed $value, bool $default = true): bool
    {
        if ($value === null) {
            return $default;
        }
        if (is_bool($value)) {
            return $value;
        }
        $s = strtolower(trim((string) $value));

        if (in_array($s, ['0', 'false', 'no', 'inactive', 'off'], true)) {
            return false;
        }

        return in_array($s, ['1', 'true', 'yes', 'active', 'on'], true) || $default && $s === '';
    }

    /**
     * @return array<int, string>
     */
    protected function flattenValidationErrors(ValidationException $e): array
    {
        $messages = [];
        foreach ($e->errors() as $fieldErrors) {
            foreach ($fieldErrors as $message) {
                $messages[] = $message;
            }
        }

        return $messages;
    }

    protected function stringOrNull(mixed $value): ?string
    {
        if ($value === null) {
            return null;
        }
        $s = trim((string) $value);

        return $s === '' ? null : $s;
    }

    protected function parseImageUrl(array $row, array $aliases = []): ?string
    {
        $normalized = $this->normalizeRow($row, $aliases);
        foreach (['image_url', 'image', 'cover_image', 'logo', 'logo_url'] as $key) {
            if (! empty($normalized[$key])) {
                return $this->stringOrNull($normalized[$key]);
            }
        }

        return null;
    }
}
