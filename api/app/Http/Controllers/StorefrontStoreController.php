<?php

namespace App\Http\Controllers;

use App\Models\StoreSetting;
use Exception;
use Illuminate\Support\Facades\Log;

class StorefrontStoreController extends Controller
{
    public function getStoreThemePublic()
    {
        try {
            $settings = StoreSetting::current();

            return response()->json([
                'message' => 'OK',
                'theme' => $settings->toThemePayload(),
            ], 200);
        } catch (Exception $e) {
            Log::error('getStoreThemePublic: '.$e->getMessage());

            return response()->json(['error' => 'Could not load store theme'], 500);
        }
    }

    public function getPrivacyPolicyPublic()
    {
        try {
            $settings = StoreSetting::current();

            return response()->json([
                'message' => 'OK',
                'policy' => [
                    'content' => $settings->privacy_policy,
                    'version' => (int) ($settings->privacy_policy_version ?? 0),
                    'updated_at' => $settings->privacy_policy_updated_at,
                ],
            ], 200);
        } catch (Exception $e) {
            Log::error('getPrivacyPolicyPublic: '.$e->getMessage());

            return response()->json(['error' => 'Could not load privacy policy'], 500);
        }
    }
}
