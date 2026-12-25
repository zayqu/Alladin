<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class AdminUserSeeder extends Seeder
{
    public function run(): void
    {
        $adminRoleId = DB::table('roles')->where('name', 'admin')->value('id');
        if (! $adminRoleId) {
            return;
        }

        // Random password, shown once. An existing account is never changed.
        $password = Str::password(20);
        $user = User::query()->firstOrCreate(
            ['email' => 'admin@alladin.store'],
            [
                'name' => 'Alladin Admin',
                'password' => Hash::make($password),
                'role_id' => $adminRoleId,
                'country_code' => '+255',
                'phone' => '712000000',
            ]
        );
        if ($user->wasRecentlyCreated) {
            $this->command?->warn("Admin login: {$user->email} — password (shown once, save it now): {$password}");
        }
    }
}
