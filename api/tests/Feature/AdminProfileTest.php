<?php

namespace Tests\Feature;

use App\Models\User;
use Database\Seeders\AdminUserSeeder;
use Database\Seeders\CurrencySeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AdminProfileTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed([RoleSeeder::class, CurrencySeeder::class, AdminUserSeeder::class]);
    }

    public function test_admin_can_change_own_password(): void
    {
        $admin = User::where('email', 'admin@alladin.store')->firstOrFail();
        $admin->forceFill(['password' => Hash::make('oldsecret1')])->save();
        Sanctum::actingAs($admin);

        $this->putJson('/api/v1/admin/changeMyPassword', [
            'current_password' => 'oldsecret1',
            'new_password' => 'newsecret1',
            'new_password_confirmation' => 'newsecret1',
        ])->assertOk();

        $admin->refresh();
        $this->assertTrue(Hash::check('newsecret1', $admin->password));
    }

    public function test_change_password_rejects_wrong_current_password(): void
    {
        $admin = User::where('email', 'admin@alladin.store')->firstOrFail();
        Sanctum::actingAs($admin);

        $this->putJson('/api/v1/admin/changeMyPassword', [
            'current_password' => 'wrong-password',
            'new_password' => 'newsecret1',
            'new_password_confirmation' => 'newsecret1',
        ])->assertStatus(422);
    }
}
