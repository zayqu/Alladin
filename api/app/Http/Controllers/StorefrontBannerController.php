<?php

namespace App\Http\Controllers;

use App\Models\Banner;
use App\Models\StoreSetting;
use Exception;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class StorefrontBannerController extends Controller
{
    /**
     * Active banners for the storefront (no auth).
     */
    public function getBannersPublic(Request $request)
    {
        try {
            $now = now();
            $placement = $request->input('placement');

            $q = Banner::query()
                ->where('is_active', true)
                ->where(function ($query) use ($now) {
                    $query->whereNull('starts_at')
                        ->orWhere('starts_at', '<=', $now);
                })
                ->where(function ($query) use ($now) {
                    $query->whereNull('ends_at')
                        ->orWhere('ends_at', '>=', $now);
                })
                ->orderBy('sort_order')
                ->orderByDesc('id');

            if ($request->filled('placement')) {
                $q->where('placement', $placement);
            }

            $banners = $q->limit(50)->get();
            if ($placement === 'popup' && ($update = StoreSetting::current()->updatePopupFor($request))) {
                $banners = collect([$update])->concat($banners);
            }

            return response()->json([
                'message' => 'Banners fetched',
                'banners' => $banners,
            ], 200);
        } catch (Exception $e) {
            Log::error('getBannersPublic: '.$e->getMessage());

            return response()->json(['error' => 'Error fetching banners'], 500);
        }
    }
}
