<?php

namespace App\Services;

use App\Models\Category;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class CategoryImportService
{
    /** @var array<string, int|null> */
    private array $parentCache = [];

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
            $existing = Category::query()->where('slug', $slug)->first();

            if ($existing) {
                $existing->fill($payload);
                $existing->save();
                $category = $existing;
                $updated++;
            } else {
                $category = Category::create($payload);
                $created++;
            }

            if (! $imageUrl) {
                continue;
            }

            $stored = $this->remoteImageService->downloadCompressAndStore($imageUrl, 'categories', preserveWebp: true);
            if ($stored === null) {
                $imagesSkipped++;

                continue;
            }

            $category->image_path = $stored['path'];
            $category->save();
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
            'parent' => 'nullable|string|max:191',
            'sort_order' => 'nullable|integer|min:0',
            'is_active' => 'nullable',
        ]);

        if ($validator->fails()) {
            throw new ValidationException($validator);
        }

        $data = $validator->validated();
        $slug = ! empty($data['slug']) ? Str::slug($data['slug']) : Str::slug($data['name']);

        $parentId = null;
        if (! empty($data['parent'])) {
            $parentId = $this->resolveParentId($data['parent']);
            if (! $parentId) {
                throw ValidationException::withMessages([
                    'parent' => ["Parent category \"{$data['parent']}\" was not found"],
                ]);
            }
        }

        return [
            'parent_id' => $parentId,
            'name' => $data['name'],
            'slug' => $slug,
            'description' => $data['description'] ?? null,
            'sort_order' => $data['sort_order'] ?? 0,
            'is_active' => $this->parseBool($data['is_active'] ?? true),
        ];
    }

    private function resolveParentId(string $value): ?int
    {
        $cacheKey = strtolower(trim($value));
        if (array_key_exists($cacheKey, $this->parentCache)) {
            return $this->parentCache[$cacheKey];
        }

        if (ctype_digit($cacheKey)) {
            $id = (int) $cacheKey;
            $exists = DB::table('categories')->where('id', $id)->whereNull('deleted_at')->exists();
            $this->parentCache[$cacheKey] = $exists ? $id : null;

            return $this->parentCache[$cacheKey];
        }

        $id = DB::table('categories')
            ->whereNull('deleted_at')
            ->where(function ($q) use ($value, $cacheKey) {
                $q->whereRaw('LOWER(name) = ?', [$cacheKey])
                    ->orWhereRaw('LOWER(slug) = ?', [$cacheKey])
                    ->orWhere('name', $value);
            })
            ->value('id');

        $this->parentCache[$cacheKey] = $id ? (int) $id : null;

        return $this->parentCache[$cacheKey];
    }

  /**
     * @param  array<string, mixed>  $row
     */
    private function parseImageUrl(array $row): ?string
    {
        $normalized = $this->normalizeRow($row);
        foreach (['image_url', 'image', 'cover_image', 'cover_image_url'] as $key) {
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
            'category_name' => 'name',
            'title' => 'name',
            'parent_category' => 'parent',
            'parent_name' => 'parent',
            'sort' => 'sort_order',
            'active' => 'is_active',
            'status' => 'is_active',
            'image' => 'image_url',
            'cover' => 'image_url',
            'cover_image' => 'image_url',
            'logo' => 'image_url',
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
