<?php

namespace App\Http\Controllers;

use App\Models\Banner;
use App\Support\ImageUploadRules;
use Exception;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;

class AdminBannerController extends Controller
{
    public function getBanners(Request $request)
    {
        try {
            $rows = Banner::query()
                ->orderBy('sort_order')
                ->orderByDesc('id')
                ->paginate(min(max((int) $request->input('per_page', 50), 1), 200));

            return response()->json(['message' => 'Banners fetched', 'banners' => $rows], 200);
        } catch (Exception $e) {
            Log::error('getBanners: '.$e->getMessage());

            return response()->json(['error' => 'Error fetching banners'], 500);
        }
    }

    public function getBanner(int $id)
    {
        try {
            $b = Banner::query()->find($id);
            if (! $b) {
                return response()->json(['error' => 'Not found'], 404);
            }

            return response()->json(['message' => 'Banner fetched', 'banner' => $b], 200);
        } catch (Exception $e) {
            Log::error('getBanner: '.$e->getMessage());

            return response()->json(['error' => 'Error fetching banner'], 500);
        }
    }

    public function addBanner(Request $request)
    {
        try {
            $data = $request->validate([
                'title' => 'required|string|max:191',
                'subtitle' => 'nullable|string|max:500',
                'image_url' => 'required|string|max:2048',
                'link_url' => 'nullable|string|max:2048',
                'button_label' => 'nullable|string|max:64',
                'placement' => 'nullable|string|max:64',
                'sort_order' => 'nullable|integer|min:0|max:65000',
                'is_active' => 'boolean',
                'starts_at' => 'nullable|date',
                'ends_at' => 'nullable|date',
            ]);

            $b = Banner::query()->create(array_merge($data, [
                'placement' => $data['placement'] ?? 'home_hero',
                'sort_order' => $data['sort_order'] ?? 0,
                'is_active' => $data['is_active'] ?? true,
            ]));

            return response()->json(['message' => 'Banner created', 'banner' => $b], 201);
        } catch (ValidationException $e) {
            return response()->json(['message' => 'Validation failed', 'errors' => $e->errors()], 422);
        } catch (Exception $e) {
            Log::error('addBanner: '.$e->getMessage());

            return response()->json(['error' => 'Error creating banner'], 500);
        }
    }

    public function updateBanner(Request $request, int $id)
    {
        try {
            $b = Banner::query()->find($id);
            if (! $b) {
                return response()->json(['error' => 'Not found'], 404);
            }

            $data = $request->validate([
                'title' => 'sometimes|string|max:191',
                'subtitle' => 'nullable|string|max:500',
                'image_url' => 'sometimes|string|max:2048',
                'link_url' => 'nullable|string|max:2048',
                'button_label' => 'nullable|string|max:64',
                'placement' => 'nullable|string|max:64',
                'sort_order' => 'nullable|integer|min:0|max:65000',
                'is_active' => 'boolean',
                'starts_at' => 'nullable|date',
                'ends_at' => 'nullable|date',
            ]);

            $b->fill($data);
            $b->save();

            return response()->json(['message' => 'Banner updated', 'banner' => $b->fresh()], 200);
        } catch (ValidationException $e) {
            return response()->json(['message' => 'Validation failed', 'errors' => $e->errors()], 422);
        } catch (Exception $e) {
            Log::error('updateBanner: '.$e->getMessage());

            return response()->json(['error' => 'Error updating banner'], 500);
        }
    }

    public function uploadBannerImage(Request $request)
    {
        try {
            $request->validate(ImageUploadRules::imageField());

            $path = $request->file('image')->store('banners', 'public');
            $url = Storage::disk('public')->url($path);

            return response()->json([
                'message' => 'Banner image uploaded',
                'url' => $url,
                'path' => $path,
            ], 201);
        } catch (ValidationException $e) {
            return response()->json(['message' => 'Validation failed', 'errors' => $e->errors()], 422);
        } catch (Exception $e) {
            Log::error('uploadBannerImage: '.$e->getMessage());

            return response()->json(['error' => 'Error uploading banner image'], 500);
        }
    }

    public function deleteBanner(int $id)
    {
        try {
            $b = Banner::query()->find($id);
            if (! $b) {
                return response()->json(['error' => 'Not found'], 404);
            }

            $b->delete();

            return response()->json(['message' => 'Banner deleted'], 200);
        } catch (Exception $e) {
            Log::error('deleteBanner: '.$e->getMessage());

            return response()->json(['error' => 'Error deleting banner'], 500);
        }
    }

    public function deleteBannersBatch(Request $request)
    {
        $data = $request->validate([
            'banner_ids' => 'required|array|list|max:500',
            'banner_ids.*' => 'required|integer|min:1|distinct',
        ]);

        $deleted = Banner::query()->whereKey($data['banner_ids'])->delete();

        return response()->json([
            'deleted_count' => $deleted,
            'unavailable_count' => count($data['banner_ids']) - $deleted,
        ]);
    }
}
