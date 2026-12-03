<?php

namespace App\Services;

use App\Models\Supplier;
use App\Services\Concerns\ImportRowHelpers;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class SupplierImportService
{
    use ImportRowHelpers;

    private const ALIASES = [
        'company' => 'company_name',
        'supplier_name' => 'company_name',
        'contact' => 'contact_name',
        'active' => 'is_active',
        'status' => 'is_active',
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
                    'name' => $this->stringOrNull($row['company_name'] ?? $row['name'] ?? null),
                    'messages' => $this->flattenValidationErrors($e),
                ];

                continue;
            }

            $lookupCode = $payload['code'] ?? Str::slug($payload['company_name']);
            $existing = $payload['code']
                ? Supplier::query()->where('code', $payload['code'])->first()
                : Supplier::query()->whereRaw('LOWER(company_name) = ?', [strtolower($payload['company_name'])])->first();

            if ($existing) {
                $existing->fill($payload);
                $existing->save();
                $updated++;
            } else {
                if (empty($payload['code'])) {
                    $payload['code'] = $this->uniqueCode($lookupCode);
                }
                Supplier::create($payload);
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
            'code' => 'nullable|string|max:64',
            'company_name' => 'required|string|max:191',
            'contact_name' => 'nullable|string|max:191',
            'email' => 'nullable|email|max:191',
            'phone' => 'nullable|string|max:32',
            'address' => 'nullable|string|max:1000',
            'notes' => 'nullable|string|max:5000',
            'is_active' => 'nullable',
        ]);

        if ($validator->fails()) {
            throw new ValidationException($validator);
        }

        $data = $validator->validated();

        return [
            'code' => $data['code'] ?? null,
            'company_name' => $data['company_name'],
            'contact_name' => $data['contact_name'] ?? null,
            'email' => $data['email'] ?? null,
            'phone' => $data['phone'] ?? null,
            'address' => $data['address'] ?? null,
            'notes' => $data['notes'] ?? null,
            'is_active' => $this->parseBool($data['is_active'] ?? true),
        ];
    }

    private function uniqueCode(string $base): string
    {
        $code = Str::upper(Str::limit(preg_replace('/[^A-Za-z0-9_-]/', '', str_replace(' ', '-', $base)) ?? 'SUP', 32, ''));
        if ($code === '') {
            $code = 'SUP';
        }
        $candidate = $code;
        $n = 1;
        while (Supplier::query()->where('code', $candidate)->exists()) {
            $candidate = $code.'-'.$n;
            $n++;
        }

        return $candidate;
    }
}
