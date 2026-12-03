<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class CurrencySeeder extends Seeder
{
    public function run(): void
    {
        $now = now();

        DB::table('currencies')->whereNull('deleted_at')->update(['is_default' => false]);

        $currencies = [
            [
                'code' => 'TZS',
                'name' => 'Tanzanian Shilling',
                'symbol' => 'TZS',
                'decimal_places' => 0,
                'rate_to_tzs' => 1,
                'is_active' => true,
                'is_default' => true,
                'sort_order' => 0,
                'created_at' => $now,
                'updated_at' => $now,
            ],
            [
                'code' => 'USD',
                'name' => 'US Dollar',
                'symbol' => '$',
                'decimal_places' => 2,
                'rate_to_tzs' => 2600,
                'is_active' => true,
                'is_default' => false,
                'sort_order' => 10,
                'created_at' => $now,
                'updated_at' => $now,
            ],
            [
                'code' => 'CNY',
                'name' => 'Chinese Yuan',
                'symbol' => '¥',
                'decimal_places' => 2,
                'rate_to_tzs' => 360,
                'is_active' => true,
                'is_default' => false,
                'sort_order' => 20,
                'created_at' => $now,
                'updated_at' => $now,
            ],
        ];

        foreach ($currencies as $c) {
            DB::table('currencies')->updateOrInsert(
                ['code' => $c['code']],
                $c
            );
        }
    }
}
