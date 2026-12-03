<?php

namespace App\Services;

use App\Models\MarketingDiscount;
use App\Services\Concerns\ImportRowHelpers;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class MarketingDiscountImportService
{
    use ImportRowHelpers;

    private const ALIASES = [
        'discount_name' => 'name',
        'discount_type' => 'type',
        'discount_value' => 'value',
        'min_order' => 'minimum_order_tzs',
        'minimum_order' => 'minimum_order_tzs',
        'max_discount' => 'maximum_discount_tzs',
        'maximum_discount' => 'maximum_discount_tzs',
        'applies' => 'applies_to',
        'category' => 'category_ref',
        'category_slug' => 'category_ref',
        'product' => 'product_ref',
        'product_sku' => 'product_ref',
        'active' => 'is_active',
        'status' => 'is_active',
        'start' => 'starts_at',
        'start_date' => 'starts_at',
        'end' => 'ends_at',
        'end_date' => 'ends_at',
    ];

    /**
     * @param  array<int, array<string, mixed>>  $rows
     */
    public function importRows(array $rows): array
    {
        $created = 0;
        $updated = 0;
        $failed = 0;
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

            $existing = MarketingDiscount::query()->where('slug', $payload['slug'])->first();

            if ($existing) {
                $existing->fill($payload);
                $existing->save();
                $updated++;
            } else {
                MarketingDiscount::create($payload);
                $created++;
            }
        }

        return [
            'created' => $created,
            'updated' => $updated,
            'failed' => $failed,
            'images_imported' => 0,
            'images_skipped' => 0,
            'errors' => $errors,
        ];
    }

    /**
     * @param  array<string, mixed>  $row
     * @return array<string, mixed>
     */
    private function buildPayload(array $row): array
    {
        $normalized = $this->normalizeRow($row, self::ALIASES);

        $validator = Validator::make($normalized, [
            'name' => 'required|string|max:191',
            'slug' => 'nullable|string|max:191',
            'type' => 'required|string|in:percentage,fixed_amount,fixed,percent,%',
            'value' => 'required|numeric|min:0',
            'minimum_order_tzs' => 'nullable|numeric|min:0',
            'maximum_discount_tzs' => 'nullable|numeric|min:0',
            'applies_to' => 'required|string|in:all,category,product',
            'category_ref' => 'nullable|string|max:191',
            'product_ref' => 'nullable|string|max:191',
            'is_active' => 'nullable',
            'starts_at' => 'nullable|date',
            'ends_at' => 'nullable|date',
            'priority' => 'nullable|integer|min:0|max:65000',
        ]);

        if ($validator->fails()) {
            throw new ValidationException($validator);
        }

        $data = $validator->validated();
        $type = strtolower($data['type']);
        if (in_array($type, ['fixed', 'fixed_amount'], true)) {
            $type = 'fixed_amount';
        } elseif (in_array($type, ['percent', '%'], true)) {
            $type = 'percentage';
        }

        $appliesTo = strtolower($data['applies_to']);
        $categoryId = null;
        $productId = null;

        if ($appliesTo === 'category') {
            if (empty($data['category_ref'])) {
                throw ValidationException::withMessages([
                    'category_ref' => ['category_ref is required when applies_to is category'],
                ]);
            }
            $categoryId = $this->resolveCategoryId($data['category_ref']);
            if (! $categoryId) {
                throw ValidationException::withMessages([
                    'category_ref' => ["Category \"{$data['category_ref']}\" was not found"],
                ]);
            }
        }

        if ($appliesTo === 'product') {
            if (empty($data['product_ref'])) {
                throw ValidationException::withMessages([
                    'product_ref' => ['product_ref is required when applies_to is product'],
                ]);
            }
            $productId = $this->resolveProductId($data['product_ref']);
            if (! $productId) {
                throw ValidationException::withMessages([
                    'product_ref' => ["Product \"{$data['product_ref']}\" was not found"],
                ]);
            }
        }

        $slug = ! empty($data['slug']) ? Str::slug($data['slug']) : Str::slug($data['name']);
        if ($slug === '') {
            $slug = 'discount-'.Str::lower(Str::random(8));
        }

        return [
            'name' => $data['name'],
            'slug' => $slug,
            'type' => $type,
            'value' => $data['value'],
            'minimum_order_tzs' => $data['minimum_order_tzs'] ?? 0,
            'maximum_discount_tzs' => $data['maximum_discount_tzs'] ?? null,
            'applies_to' => $appliesTo,
            'category_id' => $categoryId,
            'product_id' => $productId,
            'is_active' => $this->parseBool($data['is_active'] ?? true),
            'starts_at' => $data['starts_at'] ?? null,
            'ends_at' => $data['ends_at'] ?? null,
            'priority' => $data['priority'] ?? 0,
        ];
    }

    private function resolveCategoryId(string $value): ?int
    {
        $key = strtolower(trim($value));
        if (ctype_digit($key)) {
            $id = (int) $key;

            return DB::table('categories')->where('id', $id)->whereNull('deleted_at')->exists() ? $id : null;
        }

        $id = DB::table('categories')
            ->whereNull('deleted_at')
            ->where(function ($q) use ($value, $key) {
                $q->whereRaw('LOWER(name) = ?', [$key])
                    ->orWhereRaw('LOWER(slug) = ?', [$key])
                    ->orWhere('name', $value);
            })
            ->value('id');

        return $id ? (int) $id : null;
    }

    private function resolveProductId(string $value): ?int
    {
        $key = strtolower(trim($value));
        if (ctype_digit($key)) {
            $id = (int) $key;

            return DB::table('products')->where('id', $id)->whereNull('deleted_at')->exists() ? $id : null;
        }

        $id = DB::table('products')
            ->whereNull('deleted_at')
            ->where(function ($q) use ($value, $key) {
                $q->whereRaw('LOWER(sku) = ?', [$key])
                    ->orWhereRaw('LOWER(slug) = ?', [$key])
                    ->orWhere('sku', $value);
            })
            ->value('id');

        return $id ? (int) $id : null;
    }
}
