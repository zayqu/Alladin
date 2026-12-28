<?php

namespace App\Services;

use App\Models\Coupon;
use App\Services\Concerns\ImportRowHelpers;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class CouponImportService
{
    use ImportRowHelpers;

    private const ALIASES = [
        'coupon_code' => 'code',
        'discount_type' => 'type',
        'discount_value' => 'value',
        'min_order' => 'minimum_order_tzs',
        'minimum_order' => 'minimum_order_tzs',
        'max_discount' => 'maximum_discount_tzs',
        'maximum_discount' => 'maximum_discount_tzs',
        'usage_limit' => 'usage_limit',
        'active' => 'is_active',
        'status' => 'is_active',
        'expires' => 'expires_at',
        'expiry' => 'expires_at',
        'expiry_date' => 'expires_at',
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
                    'name' => $this->stringOrNull($row['code'] ?? null),
                    'messages' => $this->flattenValidationErrors($e),
                ];

                continue;
            }

            $existing = Coupon::query()->where('code', $payload['code'])->first();

            if ($existing) {
                $existing->fill($payload);
                $existing->save();
                $updated++;
            } else {
                Coupon::create($payload);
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
            'type' => 'required|string|in:percentage,fixed,percent,%',
            'value' => ['required', 'numeric', 'min:0.01', Rule::when(strtolower((string) ($normalized['type'] ?? '')) !== 'fixed', 'max:100')],
            'minimum_order_tzs' => 'nullable|numeric|min:0',
            'maximum_discount_tzs' => 'nullable|numeric|min:0',
            'usage_limit' => 'nullable|integer|min:1',
            'is_active' => 'nullable',
            'expires_at' => 'nullable|date',
        ]);

        if ($validator->fails()) {
            throw new ValidationException($validator);
        }

        $data = $validator->validated();
        $type = strtolower($data['type']);
        if (in_array($type, ['percent', '%'], true)) {
            $type = 'percentage';
        }

        $code = strtoupper($data['code'] ?? Str::random(8));

        return [
            'code' => $code,
            'type' => $type,
            'value' => $data['value'],
            'minimum_order_tzs' => $data['minimum_order_tzs'] ?? 0,
            'maximum_discount_tzs' => $data['maximum_discount_tzs'] ?? null,
            'usage_limit' => $data['usage_limit'] ?? null,
            'is_active' => $this->parseBool($data['is_active'] ?? true),
            'expires_at' => $data['expires_at'] ?? null,
        ];
    }
}
