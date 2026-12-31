<?php

namespace App\Http\Controllers;

use App\Models\StoreSetting;
use App\Services\ExchangeRates;
use Exception;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class AdminStoreSettingController extends Controller
{
    public function getStoreSettings()
    {
        try {
            $settings = StoreSetting::current();

            return response()->json([
                'message' => 'OK',
                'settings' => $settings,
            ], 200);
        } catch (Exception $e) {
            Log::error('getStoreSettings: '.$e->getMessage());

            return response()->json(['error' => 'Could not load store settings'], 500);
        }
    }

    public function updateStoreSettings(Request $request)
    {
        $data = $request->validate([
            'store_name' => 'nullable|string|max:255',
            'tagline' => 'nullable|string|max:255',
            'description' => 'nullable|string|max:65000',
            'email' => 'nullable|email|max:255',
            'phone' => 'nullable|string|max:64',
            'android_app_url' => 'nullable|url:https|max:500',
            'ios_app_url' => 'nullable|url:https|max:500',
            'android_app_version' => 'nullable|string|regex:/^\d{1,3}\.\d{1,3}\.\d{1,3}$/',
            'ios_app_version' => 'nullable|string|regex:/^\d{1,3}\.\d{1,3}\.\d{1,3}$/',
            'app_minimum_version' => 'nullable|string|regex:/^\d{1,3}\.\d{1,3}\.\d{1,3}$/',
            'address' => 'nullable|string|max:500',
            'language' => 'nullable|string|max:16',
            'timezone' => 'nullable|string|max:64',
            'date_format' => 'nullable|string|max:32',
            'weight_unit' => 'nullable|string|max:8',
            'dimension_unit' => 'nullable|string|max:8',
            'maintenance_mode' => 'nullable|boolean',
            'guest_checkout' => 'nullable|boolean',
            'show_out_of_stock' => 'nullable|boolean',
            'logo_url' => 'nullable|string|max:2000',
            'primary_color' => 'nullable|string|max:16',
            'secondary_color' => 'nullable|string|max:16',
            'welcome_message' => 'nullable|string|max:500',
            'privacy_policy' => 'nullable|string|max:65000',
            'delivery_time' => 'nullable|string|max:120',
            'express_time' => 'nullable|string|max:120',
            'ships_from' => 'nullable|string|max:120',
            'returns_policy' => 'nullable|string|max:65000',
            'terms_of_service' => 'nullable|string|max:65000',
            'review_ask_days' => 'sometimes|required|integer|min:0|max:60',
            'google_review_url' => 'nullable|url:https|max:500',
            'price_lock_days' => 'sometimes|integer|min:0|max:90',
            'shilling_buffer_percent' => 'sometimes|numeric|min:0|max:20',
            'rate_jump_percent' => 'sometimes|numeric|min:0.5|max:50',
            'stock_hold_days' => 'sometimes|integer|min:0|max:30',
            'admin_idle_minutes' => 'sometimes|integer|min:10|max:1440',
        ]);

        try {
            $settings = StoreSetting::current();

            // Publishing a new/changed privacy policy bumps the version so every
            // customer is asked to re-accept before placing their next order.
            if (array_key_exists('privacy_policy', $data)) {
                $newPolicy = trim((string) ($data['privacy_policy'] ?? ''));
                $oldPolicy = trim((string) ($settings->privacy_policy ?? ''));
                if ($newPolicy !== '' && $newPolicy !== $oldPolicy) {
                    $data['privacy_policy_version'] = ((int) $settings->privacy_policy_version) + 1;
                    $data['privacy_policy_updated_at'] = now();
                }
                if ($newPolicy === '') {
                    unset($data['privacy_policy']);
                }
            }

            $settings->fill($data);
            if ($settings->isDirty('returns_policy')) {
                $settings->returns_policy_updated_at = now();
            }
            if ($settings->isDirty('terms_of_service')) {
                $settings->terms_updated_at = now();
            }
            $bufferChanged = $settings->isDirty('shilling_buffer_percent');
            $settings->save();
            if ($bufferChanged) {
                app(ExchangeRates::class)->refresh();
            }

            return response()->json([
                'message' => 'Store settings updated',
                'settings' => $settings->fresh(),
            ], 200);
        } catch (Exception $e) {
            Log::error('updateStoreSettings: '.$e->getMessage());

            return response()->json(['error' => 'Could not save store settings'], 500);
        }
    }
}
