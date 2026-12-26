<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class EmailSignInTest extends TestCase
{
    use RefreshDatabase;

    public function test_customers_sign_in_with_email_or_phone(): void
    {
        $role = DB::table('roles')->insertGetId(['name' => 'customer']);
        User::create(['name' => 'Asha', 'email' => 'asha@shop.test', 'password' => 'secret123', 'role_id' => $role, 'country_code' => '+255', 'phone' => '712000000']);

        $this->postJson('/api/v1/signinCustomer', ['email' => 'asha@shop.test', 'password' => 'secret123'])->assertOk()->assertJsonPath('user.name', 'Asha');
        $this->postJson('/api/v1/signinCustomer', ['country_code' => '+255', 'phone' => '0712000000', 'password' => 'secret123'])->assertOk();
        $this->postJson('/api/v1/signinCustomer', ['email' => 'asha@shop.test', 'password' => 'wrong'])->assertUnauthorized();
        $this->postJson('/api/v1/signinCustomer', ['email' => 'nobody@shop.test', 'password' => 'secret123'])->assertNotFound()
            ->assertJsonPath('error', 'No account found for this email. Create an account or check the address.');
        $this->postJson('/api/v1/signinCustomer', ['email' => 'not an email', 'password' => 'secret123'])->assertUnprocessable()->assertJsonPath('error', 'The email field must be a valid email address.');
    }
}
