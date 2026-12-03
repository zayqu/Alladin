<?php

namespace App\Services;

use App\Models\Warehouse;
use App\Services\Concerns\ImportRowHelpers;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class WarehouseImportService
{
    use ImportRowHelpers;

    private const ALIASES = [
        'warehouse_name' => 'name',
        'address' => 'address_line',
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

            $existing = Warehouse::query()->where('code', $payload['code'])->first();

            if ($existing) {
                $existing->fill($payload);
                $existing->save();
                $updated++;
            } else {
                Warehouse::create($payload);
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
            'code' => 'required|string|max:32',
            'name' => 'required|string|max:191',
            'phone' => 'nullable|string|max:32',
            'address_line' => 'nullable|string|max:500',
            'city' => 'nullable|string|max:128',
            'region' => 'nullable|string|max:128',
            'country' => 'nullable|string|max:128',
            'is_active' => 'nullable',
            'sort_order' => 'nullable|integer|min:0|max:65000',
        ]);

        if ($validator->fails()) {
            throw new ValidationException($validator);
        }

        $data = $validator->validated();

        return [
            'code' => Str::upper($data['code']),
            'name' => $data['name'],
            'phone' => $data['phone'] ?? null,
            'address_line' => $data['address_line'] ?? null,
            'city' => $data['city'] ?? null,
            'region' => $data['region'] ?? null,
            'country' => $data['country'] ?? 'Tanzania',
            'is_active' => $this->parseBool($data['is_active'] ?? true),
            'sort_order' => $data['sort_order'] ?? 0,
        ];
    }
}
