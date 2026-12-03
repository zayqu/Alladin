<?php

namespace App\Services;

use App\Models\CustomerGroup;
use App\Services\Concerns\ImportRowHelpers;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class CustomerGroupImportService
{
    use ImportRowHelpers;

    private const ALIASES = [
        'group_name' => 'name',
        'discount' => 'default_discount_percent',
        'discount_percent' => 'default_discount_percent',
        'min_order' => 'minimum_order_tzs',
        'minimum_order' => 'minimum_order_tzs',
        'tax_exempt' => 'tax_exempt',
        'free_shipping' => 'free_shipping',
        'active' => 'is_active',
        'status' => 'is_active',
        'sort' => 'sort_order',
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

            $existing = CustomerGroup::query()->where('slug', $payload['slug'])->first();

            if ($existing) {
                $existing->fill($payload);
                $existing->save();
                $updated++;
            } else {
                CustomerGroup::create($payload);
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
            'description' => 'nullable|string|max:2000',
            'default_discount_percent' => 'nullable|numeric|min:0|max:100',
            'minimum_order_tzs' => 'nullable|numeric|min:0',
            'tax_exempt' => 'nullable',
            'free_shipping' => 'nullable',
            'sort_order' => 'nullable|integer|min:0|max:65000',
            'is_active' => 'nullable',
        ]);

        if ($validator->fails()) {
            throw new ValidationException($validator);
        }

        $data = $validator->validated();
        $slug = ! empty($data['slug']) ? Str::slug($data['slug']) : Str::slug($data['name']);
        if ($slug === '') {
            $slug = 'group-'.Str::lower(Str::random(8));
        }

        return [
            'name' => $data['name'],
            'slug' => $slug,
            'description' => $data['description'] ?? null,
            'default_discount_percent' => $data['default_discount_percent'] ?? null,
            'minimum_order_tzs' => $data['minimum_order_tzs'] ?? null,
            'tax_exempt' => $this->parseBool($data['tax_exempt'] ?? false, false),
            'free_shipping' => $this->parseBool($data['free_shipping'] ?? false, false),
            'sort_order' => $data['sort_order'] ?? 0,
            'is_active' => $this->parseBool($data['is_active'] ?? true),
        ];
    }
}
