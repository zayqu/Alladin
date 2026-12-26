<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class ForgotPasswordTest extends TestCase
{
    use RefreshDatabase;

    public function test_customer_resets_a_forgotten_password_once(): void
    {
        Notification::fake();
        Config::set('app.storefront_url', 'https://shop.test');
        $user = User::create(['name' => 'Buyer', 'email' => 'buyer@shop.test', 'password' => 'old-secret']);
        $user->createToken('phone');

        $known = $this->postJson('/api/v1/forgotPassword', ['email' => 'buyer@shop.test'])->assertOk()->json();
        $unknown = $this->postJson('/api/v1/forgotPassword', ['email' => 'nobody@shop.test'])->assertOk()->json();
        $this->assertSame($known, $unknown);

        $token = null;
        Notification::assertSentTo($user, ResetPassword::class, function ($n) use (&$token, $user) {
            $token = $n->token;
            $url = $n->toMail($user)->actionUrl;

            return str_starts_with($url, 'https://shop.test/auth/reset-password?token=') && str_ends_with($url, 'email=buyer%40shop.test');
        });

        $body = ['email' => 'buyer@shop.test', 'token' => $token, 'password' => 'new-secret', 'password_confirmation' => 'new-secret'];
        $this->postJson('/api/v1/resetPassword', ['token' => 'wrong'] + $body)->assertStatus(422);
        $this->postJson('/api/v1/resetPassword', $body)->assertOk();
        $this->assertTrue(Hash::check('new-secret', $user->fresh()->password));
        $this->assertSame(0, $user->tokens()->count());
        $this->postJson('/api/v1/resetPassword', $body)->assertStatus(422);
    }
}
