<?php

namespace App\Models;

use App\Support\PublicMediaUrl;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;

class StoreSetting extends Model
{
    protected $hidden = ['backup_lock', 'backup_key'];

    protected $fillable = [
        'store_name',
        'tagline',
        'description',
        'email',
        'phone',
        'android_app_url',
        'ios_app_url',
        'android_app_version',
        'ios_app_version',
        'app_minimum_version',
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
        'express_time',
        'ships_from',
        'returns_policy',
        'returns_policy_updated_at',
        'terms_of_service',
        'terms_updated_at',
        'review_ask_days',
        'google_review_url',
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
            'terms_updated_at' => 'datetime',
            'review_ask_days' => 'integer',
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
            'address' => null,
            'language' => 'en',
            'timezone' => 'UTC',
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

    /**
     * Apps from before 27 December 2026 have no "new version" message of their own, but they show popup banners.
     * They send no version, so this popup reaches only them.
     */
    public function updatePopupFor(Request $request): ?array
    {
        $agent = (string) $request->userAgent();
        $platform = match (true) {
            $request->hasHeader('X-App-Version') => null,
            str_starts_with($agent, 'okhttp/') => 'android',
            str_contains($agent, 'CFNetwork/') => 'ios',
            default => null,
        };
        $version = $platform ? $this->{$platform.'_app_version'} : null;
        $url = $platform ? $this->{$platform.'_app_url'} : null;

        // The new app is not in the store yet, and the old one cannot take orders any more.
        if ($platform && ! ($version && $url)) {
            return [
                'id' => 'old-app-order-on-website',
                'title' => 'Please order on our website',
                'subtitle' => 'This version of the app is too old to place orders. A new one is coming. Your account works on the website too.',
                'image_url' => null,
                'link_url' => rtrim(config('app.storefront_url'), '/'),
                'button_label' => 'Open the shop',
                'placement' => 'popup',
            ];
        }

        return $version && $url ? [
            'id' => 'app-update-'.$version,
            'title' => 'A new version of Alladin is ready',
            'subtitle' => 'Update the app to get the latest features and fixes.',
            'image_url' => null,
            'link_url' => $url,
            'button_label' => 'Update',
            'placement' => 'popup',
        ] : null;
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
            'android_app_version' => $this->android_app_version,
            'ios_app_version' => $this->ios_app_version,
            'app_minimum_version' => $this->app_minimum_version,
            'delivery_time' => $this->delivery_time,
            'express_time' => $this->express_time,
            'orders_paused' => (bool) $this->maintenance_mode,
            'has_returns_policy' => filled($this->returns_policy),
            'has_terms' => filled($this->terms_of_service),
            'google_review_url' => $this->google_review_url,
            'has_shipping_agents' => ShippingAgent::where('is_active', true)->where('is_public', true)->exists(),
        ];
    }
}
