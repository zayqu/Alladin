<?php

namespace App\Models;

use App\Support\PublicMediaUrl;
use Illuminate\Database\Eloquent\Model;

class StoreSetting extends Model
{
    protected $fillable = [
        'store_name',
        'tagline',
        'description',
        'email',
        'phone',
        'android_app_url',
        'ios_app_url',
        'address',
        'language',
        'timezone',
        'date_format',
        'weight_unit',
        'dimension_unit',
        'maintenance_mode',
        'guest_checkout',
        'show_out_of_stock',
        'logo_url',
        'primary_color',
        'secondary_color',
        'welcome_message',
        'privacy_policy',
        'privacy_policy_version',
        'privacy_policy_updated_at',
        'delivery_time',
        'returns_policy',
        'returns_policy_updated_at',
        'price_lock_days',
        'admin_idle_minutes',
        'shilling_buffer_percent',
        'rate_jump_percent',
        'stock_hold_days',
    ];

    protected function casts(): array
    {
        return [
            'maintenance_mode' => 'boolean',
            'guest_checkout' => 'boolean',
            'show_out_of_stock' => 'boolean',
            'privacy_policy_version' => 'integer',
            'price_lock_days' => 'integer',
            'admin_idle_minutes' => 'integer',
            'shilling_buffer_percent' => 'float',
            'rate_jump_percent' => 'float',
            'stock_hold_days' => 'integer',
            'privacy_policy_updated_at' => 'datetime',
            'returns_policy_updated_at' => 'datetime',
        ];
    }

    /** Current published privacy policy version (0 = no policy published yet). */
    public static function privacyPolicyVersion(): int
    {
        return (int) (static::query()->value('privacy_policy_version') ?? 0);
    }

    /** Application-wide store configuration (single row). */
    public static function current(): self
    {
        $row = static::query()->first();
        if ($row) {
            return $row;
        }

        return static::query()->create([
            'store_name' => 'Alladin',
            'tagline' => 'Luxury Accessories for Every Occasion',
            'description' => 'Premium accessories store offering authentic luxury watches, jewelry, bags, and more.',
            'email' => 'hello@alladin.store',
            'phone' => '+86 131 8746 1495',
            'android_app_url' => 'https://play.google.com/store/apps/details?id=com.alladinevents.app',
            'address' => 'Dar es Salaam, Tanzania',
            'language' => 'en',
            'timezone' => 'Africa/Dar_es_Salaam',
            'date_format' => 'DD MMM YYYY',
            'weight_unit' => 'g',
            'dimension_unit' => 'cm',
            'maintenance_mode' => false,
            'guest_checkout' => true,
            'show_out_of_stock' => true,
            'primary_color' => '#eaae36',
            'secondary_color' => '#0a0a0a',
            'welcome_message' => 'Products from China, delivered worldwide',
        ])->refresh();
    }

    /** Branding + theme fields exposed to storefront clients. */
    public function toThemePayload(): array
    {
        return [
            'store_name' => $this->store_name,
            'tagline' => $this->tagline,
            'logo_url' => PublicMediaUrl::resolve($this->logo_url),
            'primary_color' => $this->primary_color ?: '#eaae36',
            'secondary_color' => $this->secondary_color ?: '#0a0a0a',
            'welcome_message' => $this->welcome_message,
            'phone' => $this->phone,
            'email' => $this->email,
            'address' => $this->address,
            'android_app_url' => $this->android_app_url,
            'ios_app_url' => $this->ios_app_url,
            'delivery_time' => $this->delivery_time,
            'orders_paused' => (bool) $this->maintenance_mode,
            'has_returns_policy' => filled($this->returns_policy),
        ];
    }
}
