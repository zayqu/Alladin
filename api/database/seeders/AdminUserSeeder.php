<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class AdminUserSeeder extends Seeder
{
    public function run(): void
    {
        $adminRoleId = DB::table('roles')->where('name', 'admin')->value('id');
        if (! $adminRoleId) {
            return;
        }

        User::query()->updateOrCreate(
            ['email' => 'admin@alladin.store'],
            [
                'name' => 'Alladin Admin',
                'password' => Hash::make('password'),
                'role_id' => $adminRoleId,
                'country_code' => '+255',
                'phone' => '712000000',
            ]
        );
    }
}
