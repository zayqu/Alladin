<?php

namespace App\Http\Controllers;

use App\Models\MarketingDiscount;
use Exception;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class AdminMarketingDiscountController extends Controller
{
    public function getDiscounts(Request $request)
    {
        try {
            $rows = MarketingDiscount::query()
                ->orderByDesc('priority')
                ->orderBy('name')
                ->paginate(min(max((int) $request->input('per_page', 50), 1), 200));

            return response()->json(['message' => 'Discounts fetched', 'discounts' => $rows], 200);
        } catch (Exception $e) {
            Log::error('getDiscounts: '.$e->getMessage());

            return response()->json(['error' => 'Error fetching discounts'], 500);
        }
    }

    public function getDiscount(int $id)
    {
        try {
            $d = MarketingDiscount::query()->find($id);
            if (! $d) {
                return response()->json(['error' => 'Not found'], 404);
            }

            return response()->json(['message' => 'Discount fetched', 'discount' => $d], 200);
        } catch (Exception $e) {
            Log::error('getDiscount: '.$e->getMessage());

            return response()->json(['error' => 'Error fetching discount'], 500);
        }
    }

    public function addDiscount(Request $request)
    {
        try {
            $data = $request->validate([
                'name' => 'required|string|max:191',
                'slug' => 'nullable|string|max:191|unique:marketing_discounts,slug',
                'type' => 'required|string|in:percentage,fixed_amount',
                'value' => 'required|numeric|min:0',
                'minimum_order_tzs' => 'nullable|numeric|min:0',
                'maximum_discount_tzs' => 'nullable|numeric|min:0',
                'applies_to' => 'required|string|in:all,category,product',
                'category_id' => 'nullable|integer|exists:categories,id',
                'product_id' => 'nullable|integer|exists:products,id',
                'is_active' => 'boolean',
                'starts_at' => 'nullable|date',
                'ends_at' => 'nullable|date|after_or_equal:starts_at',
                'priority' => 'nullable|integer|min:0|max:65000',
            ]);

            $slug = $data['slug'] ?? Str::slug($data['name']);
            if ($slug === '') {
                $slug = 'discount-'.Str::lower(Str::random(8));
            }

            $d = MarketingDiscount::query()->create([
                'name' => $data['name'],
                'slug' => $slug,
                'type' => $data['type'],
                'value' => $data['value'],
                'minimum_order_tzs' => $data['minimum_order_tzs'] ?? 0,
                'maximum_discount_tzs' => $data['maximum_discount_tzs'] ?? null,
                'applies_to' => $data['applies_to'],
                'category_id' => $data['category_id'] ?? null,
                'product_id' => $data['product_id'] ?? null,
                'is_active' => $data['is_active'] ?? true,
                'starts_at' => $data['starts_at'] ?? null,
                'ends_at' => $data['ends_at'] ?? null,
                'priority' => $data['priority'] ?? 0,
            ]);

            return response()->json(['message' => 'Discount created', 'discount' => $d], 201);
        } catch (ValidationException $e) {
            return response()->json(['message' => 'Validation failed', 'errors' => $e->errors()], 422);
        } catch (Exception $e) {
            Log::error('addDiscount: '.$e->getMessage());

            return response()->json(['error' => 'Error creating discount'], 500);
        }
    }

    public function updateDiscount(Request $request, int $id)
    {
        try {
            $d = MarketingDiscount::query()->find($id);
            if (! $d) {
                return response()->json(['error' => 'Not found'], 404);
            }

            $data = $request->validate([
                'name' => 'sometimes|string|max:191',
                'slug' => ['sometimes', 'string', 'max:191', Rule::unique('marketing_discounts', 'slug')->ignore($id)],
                'type' => 'sometimes|string|in:percentage,fixed_amount',
                'value' => 'sometimes|numeric|min:0',
                'minimum_order_tzs' => 'nullable|numeric|min:0',
                'maximum_discount_tzs' => 'nullable|numeric|min:0',
                'applies_to' => 'sometimes|string|in:all,category,product',
                'category_id' => 'nullable|integer|exists:categories,id',
                'product_id' => 'nullable|integer|exists:products,id',
                'is_active' => 'boolean',
                'starts_at' => 'nullable|date',
                'ends_at' => 'nullable|date',
                'priority' => 'nullable|integer|min:0|max:65000',
            ]);

            $d->fill($data);
            $d->save();

            return response()->json(['message' => 'Discount updated', 'discount' => $d->fresh()], 200);
        } catch (ValidationException $e) {
            return response()->json(['message' => 'Validation failed', 'errors' => $e->errors()], 422);
        } catch (Exception $e) {
            Log::error('updateDiscount: '.$e->getMessage());

            return response()->json(['error' => 'Error updating discount'], 500);
        }
    }

    public function deleteDiscount(int $id)
    {
        try {
            $d = MarketingDiscount::query()->find($id);
            if (! $d) {
                return response()->json(['error' => 'Not found'], 404);
            }

            $d->delete();

            return response()->json(['message' => 'Discount deleted'], 200);
        } catch (Exception $e) {
            Log::error('deleteDiscount: '.$e->getMessage());

            return response()->json(['error' => 'Error deleting discount'], 500);
        }
    }

    public function deleteDiscountsBatch(Request $request)
    {
        $data = $request->validate([
            'discount_ids' => 'required|array|list|max:500',
            'discount_ids.*' => 'required|integer|min:1|distinct',
        ]);

        $deleted = MarketingDiscount::query()->whereKey($data['discount_ids'])->delete();

        return response()->json([
            'deleted_count' => $deleted,
            'unavailable_count' => count($data['discount_ids']) - $deleted,
        ]);
    }
}
