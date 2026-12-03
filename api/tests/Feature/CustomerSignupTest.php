<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class CustomerSignupTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        DB::table('roles')->insert([
            'name' => 'customer',
            'created_at' => now(),
            'updated_at' => now(),
        ]);
    }

    public function test_signup_requires_real_email(): void
    {
        $missingEmail = $this->postJson('/api/v1/signupCustomer', [
            'name' => 'Jane Doe',
            'password' => 'secret12',
            'country_code' => '+255',
            'phone' => '712345678',
        ]);
        $missingEmail->assertStatus(422);

        $response = $this->postJson('/api/v1/signupCustomer', [
            'name' => 'Jane Doe',
            'email' => 'jane@example.com',
            'password' => 'secret12',
            'country_code' => '+255',
            'phone' => '712345678',
        ]);

        $response->assertCreated();
        $this->assertDatabaseHas('users', [
            'email' => 'jane@example.com',
            'phone' => '712345678',
        ]);
    }
}
