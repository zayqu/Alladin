<?php

namespace App\Services;

use App\Models\User;
use App\Services\Concerns\ImportRowHelpers;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\ValidationException;

class CustomerImportService
{
    use ImportRowHelpers;

    private const DEFAULT_PASSWORD = 'Welcome123';

    private const ALIASES = [
        'customer_name' => 'name',
        'full_name' => 'name',
        'group' => 'customer_group',
        'group_slug' => 'customer_group',
        'country' => 'country_code',
    ];

    /** @var array<string, int|null> */
    private array $groupCache = [];

    /**
     * @param  array<int, array<string, mixed>>  $rows
     */
    public function importRows(array $rows): array
    {
        $created = 0;
        $updated = 0;
        $failed = 0;
        $errors = [];

        $customerRoleId = DB::table('roles')
            ->where('name', 'customer')
            ->whereNull('deleted_at')
            ->value('id');

        if (! $customerRoleId) {
            return [
                'created' => 0,
                'updated' => 0,
                'failed' => count($rows),
                'images_imported' => 0,
                'images_skipped' => 0,
                'errors' => [['row' => 1, 'name' => null, 'messages' => ['Customer role not initialized']]],
            ];
        }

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

            $existing = User::query()
                ->where('country_code', $payload['country_code'])
                ->where('phone', $payload['phone'])
                ->first();

            if ($existing) {
                $existing->fill([
                    'name' => $payload['name'],
                    'email' => $payload['email'],
                    'customer_group_id' => $payload['customer_group_id'],
                ]);
                if ($payload['password']) {
                    $existing->password = $payload['password'];
                }
                $existing->save();
                $updated++;
            } else {
                User::create([
                    'name' => $payload['name'],
                    'email' => $payload['email'],
                    'password' => $payload['password'],
                    'role_id' => $customerRoleId,
                    'customer_group_id' => $payload['customer_group_id'],
                    'country_code' => $payload['country_code'],
                    'phone' => $payload['phone'],
                ]);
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
            'email' => 'nullable|email|max:191',
            'password' => 'nullable|string|min:6|max:191',
            'country_code' => 'required|string|max:16',
            'phone' => 'required|string|max:32',
            'customer_group' => 'nullable|string|max:191',
        ]);

        if ($validator->fails()) {
            throw new ValidationException($validator);
        }

        $data = $validator->validated();
        $countryCode = $data['country_code'];
        $phone = $data['phone'];

        $email = $data['email'] ?? null;
        if (! $email) {
            $digits = preg_replace('/\D+/', '', $countryCode.$phone);
            $email = 'u'.$digits.'@customers.alladin';
            $n = 0;
            while (User::where('email', $email)->exists()) {
                $n++;
                $email = 'u'.$digits.'_'.$n.'@customers.alladin';
            }
        }

        $groupId = null;
        if (! empty($data['customer_group'])) {
            $groupId = $this->resolveGroupId($data['customer_group']);
            if (! $groupId) {
                throw ValidationException::withMessages([
                    'customer_group' => ["Customer group \"{$data['customer_group']}\" was not found"],
                ]);
            }
        }

        return [
            'name' => $data['name'],
            'email' => $email,
            'password' => $data['password'] ?? self::DEFAULT_PASSWORD,
            'country_code' => $countryCode,
            'phone' => $phone,
            'customer_group_id' => $groupId,
        ];
    }

    private function resolveGroupId(string $value): ?int
    {
        $cacheKey = strtolower(trim($value));
        if (array_key_exists($cacheKey, $this->groupCache)) {
            return $this->groupCache[$cacheKey];
        }

        if (ctype_digit($cacheKey)) {
            $id = (int) $cacheKey;
            $exists = DB::table('customer_groups')->where('id', $id)->whereNull('deleted_at')->exists();
            $this->groupCache[$cacheKey] = $exists ? $id : null;

            return $this->groupCache[$cacheKey];
        }

        $id = DB::table('customer_groups')
            ->whereNull('deleted_at')
            ->where(function ($q) use ($value, $cacheKey) {
                $q->whereRaw('LOWER(name) = ?', [$cacheKey])
                    ->orWhereRaw('LOWER(slug) = ?', [$cacheKey])
                    ->orWhere('name', $value);
            })
            ->value('id');

        $this->groupCache[$cacheKey] = $id ? (int) $id : null;

        return $this->groupCache[$cacheKey];
    }
}
