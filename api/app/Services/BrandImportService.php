<?php

namespace App\Services;

use App\Models\Brand;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class BrandImportService
{
    public function __construct(
        private readonly RemoteImageService $remoteImageService,
    ) {}

    /**
     * @param  array<int, array<string, mixed>>  $rows
     * @return array{created: int, updated: int, failed: int, images_imported: int, images_skipped: int, errors: array<int, array{row: int, name: ?string, messages: array<int, string>}>}
     */
    public function importRows(array $rows): array
    {
        $created = 0;
        $updated = 0;
        $failed = 0;
        $imagesImported = 0;
        $imagesSkipped = 0;
        $errors = [];

        foreach ($rows as $index => $row) {
            if (! is_array($row)) {
                $failed++;
                $errors[] = ['row' => $index + 1, 'name' => null, 'messages' => ['Invalid row format']];

                continue;
            }

            $rowNumber = (int) ($row['_row'] ?? ($index + 2));

            try {
                $payload = $this->buildPayload($row);
            } catch (ValidationException $e) {
                $failed++;
                $errors[] = [
                    'row' => $rowNumber,
                    'name' => $this->stringOrNull($row['name'] ?? null),
                    'messages' => $this->flattenValidationErrors($e),
                ];

                continue;
            }

            $imageUrl = $this->parseImageUrl($row);
            $slug = $payload['slug'];
            $existing = Brand::query()->where('slug', $slug)->first();

            if ($existing) {
                $existing->fill($payload);
                $existing->save();
                $brand = $existing;
                $updated++;
            } else {
                $brand = Brand::create($payload);
                $created++;
            }

            if (! $imageUrl) {
                continue;
            }

            $stored = $this->remoteImageService->downloadCompressAndStore($imageUrl, 'brands', preserveWebp: true);
            if ($stored === null) {
                $imagesSkipped++;

                continue;
            }

            $brand->logo_path = $stored['path'];
            $brand->save();
            $imagesImported++;
        }

        return [
            'created' => $created,
            'updated' => $updated,
            'failed' => $failed,
            'images_imported' => $imagesImported,
            'images_skipped' => $imagesSkipped,
            'errors' => $errors,
        ];
    }

    /**
     * @param  array<string, mixed>  $row
     * @return array<string, mixed>
     */
    private function buildPayload(array $row): array
    {
        $normalized = $this->normalizeRow($row);

        $validator = Validator::make($normalized, [
            'name' => 'required|string|max:191',
            'slug' => 'nullable|string|max:191',
            'description' => 'nullable|string',
            'is_active' => 'nullable',
        ]);

        if ($validator->fails()) {
            throw new ValidationException($validator);
        }

        $data = $validator->validated();
        $slug = ! empty($data['slug']) ? Str::slug($data['slug']) : Str::slug($data['name']);

        return [
            'name' => $data['name'],
            'slug' => $slug,
            'description' => $data['description'] ?? null,
            'is_active' => $this->parseBool($data['is_active'] ?? true),
        ];
    }

    /**
     * @param  array<string, mixed>  $row
     */
    private function parseImageUrl(array $row): ?string
    {
        $normalized = $this->normalizeRow($row);
        foreach (['image_url', 'image', 'logo', 'logo_url'] as $key) {
            if (! empty($normalized[$key])) {
                return $this->stringOrNull($normalized[$key]);
            }
        }

        return null;
    }

    /**
     * @param  array<string, mixed>  $row
     * @return array<string, mixed>
     */
    private function normalizeRow(array $row): array
    {
        $mapped = [];
        foreach ($row as $key => $value) {
            if ($key === '_row') {
                continue;
            }
            $mapped[$this->canonicalKey((string) $key)] = $this->cleanCell($value);
        }

        return $mapped;
    }

    private function canonicalKey(string $key): string
    {
        $k = strtolower(trim(str_replace([' ', '-'], '_', $key)));
        $aliases = [
            'brand_name' => 'name',
            'title' => 'name',
            'active' => 'is_active',
            'status' => 'is_active',
            'logo' => 'image_url',
            'logo_url' => 'image_url',
            'image' => 'image_url',
        ];

        return $aliases[$k] ?? $k;
    }

    private function cleanCell(mixed $value): mixed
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

    private function parseBool(mixed $value): bool
    {
        if (is_bool($value)) {
            return $value;
        }
        $s = strtolower(trim((string) $value));

        return in_array($s, ['1', 'true', 'yes', 'active', 'on'], true);
    }

    /**
     * @return array<int, string>
     */
    private function flattenValidationErrors(ValidationException $e): array
    {
        $messages = [];
        foreach ($e->errors() as $fieldErrors) {
            foreach ($fieldErrors as $message) {
                $messages[] = $message;
            }
        }

        return $messages;
    }

    private function stringOrNull(mixed $value): ?string
    {
        if ($value === null) {
            return null;
        }
        $s = trim((string) $value);

        return $s === '' ? null : $s;
    }
}
