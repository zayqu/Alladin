<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Database\Factories\UserFactory;
use Illuminate\Contracts\Translation\HasLocalePreference;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable implements HasLocalePreference
{
    /** @use HasFactory<UserFactory> */
    use HasApiTokens, HasFactory, Notifiable, SoftDeletes;

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'name',
        'email',
        'password',
        'role_id',
        'customer_group_id',
        'country_code',
        'phone',
        'privacy_policy_accepted_version',
        'privacy_policy_accepted_at',
    ];

    /**
     * The attributes that should be hidden for serialization.
     *
     * @var list<string>
     */
    protected $hidden = [
        'password',
        'remember_token',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'customer_group_id' => 'integer',
            'privacy_policy_accepted_version' => 'integer',
            'privacy_policy_accepted_at' => 'datetime',
            'notices_read_id' => 'integer',
            'email_order_news' => 'boolean',
            'email_messages' => 'boolean',
        ];
    }

    public function customerGroup(): BelongsTo
    {
        return $this->belongsTo(CustomerGroup::class, 'customer_group_id');
    }

    /** The language of emails to this person; null is English. */
    public function preferredLocale(): ?string
    {
        return $this->language;
    }

    /** After a password change, anyone else who was signed in has to sign in again. */
    public function signOutOtherDevices(): void
    {
        $this->tokens()->where('id', '!=', $this->currentAccessToken()?->id ?? 0)->delete();
    }
}
