<?php

namespace App\Http\Controllers;

use App\Models\StoreSetting;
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
            $settings->save();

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
