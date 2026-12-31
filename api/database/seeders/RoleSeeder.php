<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class RoleSeeder extends Seeder
{
    public function run(): void
    {
        $now = now();

        $rows = [
            ['name' => 'admin', 'label' => 'Administrator'],
            ['name' => 'manager', 'label' => 'Manager'],
            ['name' => 'staff', 'label' => 'Staff'],
            ['name' => 'customer', 'label' => 'Customer'],
            ['name' => 'agent', 'label' => 'Shipping agent'],
        ];

        foreach ($rows as $row) {
            DB::table('roles')->updateOrInsert(
                ['name' => $row['name']],
                array_merge($row, ['created_at' => $now, 'updated_at' => $now])
            );
        }
    }
}
