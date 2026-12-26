<?php

namespace App\Http\Controllers;

use App\Models\Campaign;
use Exception;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class AdminCampaignController extends Controller
{
    public function getCampaigns(Request $request)
    {
        try {
            $rows = Campaign::query()
                ->orderByDesc('id')
                ->paginate(min(max((int) $request->input('per_page', 50), 1), 200));

            return response()->json(['message' => 'Campaigns fetched', 'campaigns' => $rows], 200);
        } catch (Exception $e) {
            Log::error('getCampaigns: '.$e->getMessage());

            return response()->json(['error' => 'Error fetching campaigns'], 500);
        }
    }

    public function getCampaign(int $id)
    {
        try {
            $c = Campaign::query()->find($id);
            if (! $c) {
                return response()->json(['error' => 'Not found'], 404);
            }

            return response()->json(['message' => 'Campaign fetched', 'campaign' => $c], 200);
        } catch (Exception $e) {
            Log::error('getCampaign: '.$e->getMessage());

            return response()->json(['error' => 'Error fetching campaign'], 500);
        }
    }

    public function addCampaign(Request $request)
    {
        try {
            $data = $request->validate([
                'name' => 'required|string|max:191',
                'slug' => 'nullable|string|max:191|unique:campaigns,slug',
                'description' => 'nullable|string|max:5000',
                'status' => 'nullable|string|max:24|in:draft,scheduled,active,paused,ended',
                'marketing_discount_id' => 'nullable|integer|exists:marketing_discounts,id',
                'coupon_id' => 'nullable|integer|exists:coupons,id',
                'starts_at' => 'nullable|date',
                'ends_at' => 'nullable|date',
            ]);

            $slug = $data['slug'] ?? Str::slug($data['name']);
            if ($slug === '') {
                $slug = 'campaign-'.Str::lower(Str::random(8));
            }

            $c = Campaign::query()->create([
                'name' => $data['name'],
                'slug' => $slug,
                'description' => $data['description'] ?? null,
                'status' => $data['status'] ?? 'draft',
                'marketing_discount_id' => $data['marketing_discount_id'] ?? null,
                'coupon_id' => $data['coupon_id'] ?? null,
                'starts_at' => $data['starts_at'] ?? null,
                'ends_at' => $data['ends_at'] ?? null,
            ]);

            return response()->json(['message' => 'Campaign created', 'campaign' => $c], 201);
        } catch (ValidationException $e) {
            return response()->json(['message' => 'Validation failed', 'errors' => $e->errors()], 422);
        } catch (Exception $e) {
            Log::error('addCampaign: '.$e->getMessage());

            return response()->json(['error' => 'Error creating campaign'], 500);
        }
    }

    public function updateCampaign(Request $request, int $id)
    {
        try {
            $c = Campaign::query()->find($id);
            if (! $c) {
                return response()->json(['error' => 'Not found'], 404);
            }

            $data = $request->validate([
                'name' => 'sometimes|string|max:191',
                'slug' => ['sometimes', 'string', 'max:191', Rule::unique('campaigns', 'slug')->ignore($id)],
                'description' => 'nullable|string|max:5000',
                'status' => 'nullable|string|max:24|in:draft,scheduled,active,paused,ended',
                'marketing_discount_id' => 'nullable|integer|exists:marketing_discounts,id',
                'coupon_id' => 'nullable|integer|exists:coupons,id',
                'starts_at' => 'nullable|date',
                'ends_at' => 'nullable|date',
            ]);

            $c->fill($data);
            $c->save();

            return response()->json(['message' => 'Campaign updated', 'campaign' => $c->fresh()], 200);
        } catch (ValidationException $e) {
            return response()->json(['message' => 'Validation failed', 'errors' => $e->errors()], 422);
        } catch (Exception $e) {
            Log::error('updateCampaign: '.$e->getMessage());

            return response()->json(['error' => 'Error updating campaign'], 500);
        }
    }

    public function deleteCampaign(int $id)
    {
        try {
            $c = Campaign::query()->find($id);
            if (! $c) {
                return response()->json(['error' => 'Not found'], 404);
            }

            $c->delete();

            return response()->json(['message' => 'Campaign deleted'], 200);
        } catch (Exception $e) {
            Log::error('deleteCampaign: '.$e->getMessage());

            return response()->json(['error' => 'Error deleting campaign'], 500);
        }
    }

    public function deleteCampaignsBatch(Request $request)
    {
        $data = $request->validate([
            'campaign_ids' => 'required|array|list|max:500',
            'campaign_ids.*' => 'required|integer|min:1|distinct',
        ]);

        $deleted = Campaign::query()->whereKey($data['campaign_ids'])->delete();

        return response()->json([
            'deleted_count' => $deleted,
            'unavailable_count' => count($data['campaign_ids']) - $deleted,
        ]);
    }
}
