<?php

namespace App\Http\Controllers;

use App\Models\Coupon;
use Exception;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class AdminCouponController extends Controller
{
    // ─────────────────────────────────────────────────────────────────────────
    // GET /admin/getCoupons
    // ─────────────────────────────────────────────────────────────────────────
    public function getCoupons(Request $request)
    {
        try {
            $query = DB::table('coupons')
                ->whereNull('deleted_at');

            if ($request->filled('search')) {
                $query->where('code', 'like', '%'.$request->search.'%');
            }

            $coupons = $query->orderByDesc('created_at')->paginate($request->per_page ?? 20);

            return response()->json([
                'message' => 'Coupons fetched successfully',
                'coupons' => $coupons,
            ], 200);
        } catch (Exception $e) {
            Log::error('getCoupons: '.$e->getMessage());

            return response()->json(['error' => 'Error fetching coupons'], 500);
        }
    }

    // ─────────────────────────────────────────────────────────────────────────
    // POST /admin/addCoupon
    // ─────────────────────────────────────────────────────────────────────────
    public function addCoupon(Request $request)
    {
        try {
            $data = $request->validate([
                'code' => 'nullable|string|max:64|unique:coupons,code',
                'type' => 'required|string|in:percentage,fixed',
                'value' => ['required', 'numeric', 'min:0.01', Rule::when($request->input('type') === 'percentage', 'max:100')],
                'minimum_order_tzs' => 'nullable|numeric|min:0',
                'maximum_discount_tzs' => 'nullable|numeric|min:0',
                'usage_limit' => 'nullable|integer|min:1',
                'is_active' => 'nullable|boolean',
                'expires_at' => 'nullable|date',
            ]);

            $code = strtoupper($data['code'] ?? Str::random(8));

            Coupon::create([
                'code' => $code,
                'type' => $data['type'],
                'value' => $data['value'],
                'minimum_order_tzs' => $data['minimum_order_tzs'] ?? 0,
                'maximum_discount_tzs' => $data['maximum_discount_tzs'] ?? null,
                'usage_limit' => $data['usage_limit'] ?? null,
                'is_active' => $data['is_active'] ?? true,
                'expires_at' => $data['expires_at'] ?? null,
            ]);

            return response()->json(['message' => 'Coupon created successfully'], 201);
        } catch (ValidationException $e) {
            return response()->json(['message' => 'Validation failed', 'errors' => $e->errors()], 422);
        } catch (Exception $e) {
            Log::error('addCoupon: '.$e->getMessage());

            return response()->json(['error' => 'Error creating coupon'], 500);
        }
    }

    // ─────────────────────────────────────────────────────────────────────────
    // PUT /admin/updateCoupon/{id}
    // ─────────────────────────────────────────────────────────────────────────
    public function updateCoupon(Request $request, int $id)
    {
        try {
            $coupon = Coupon::find($id);
            if (! $coupon) {
                return response()->json(['error' => 'Coupon not found'], 404);
            }

            // A new kind is checked against the old value: 5,000 off must not become 5,000 percent.
            $request->mergeIfMissing(['value' => $coupon->value]);
            $data = $request->validate([
                'code' => 'sometimes|string|max:64|unique:coupons,code,'.$id,
                'type' => 'sometimes|string|in:percentage,fixed',
                'value' => ['sometimes', 'numeric', 'min:0.01', Rule::when($request->input('type', $coupon->type) === 'percentage', 'max:100')],
                'minimum_order_tzs' => 'nullable|numeric|min:0',
                'maximum_discount_tzs' => 'nullable|numeric|min:0',
                'usage_limit' => 'nullable|integer|min:1',
                'is_active' => 'nullable|boolean',
                'expires_at' => 'nullable|date',
            ]);

            $coupon->fill($data);
            $coupon->save();

            return response()->json(['message' => 'Coupon updated successfully'], 200);
        } catch (ValidationException $e) {
            return response()->json(['message' => 'Validation failed', 'errors' => $e->errors()], 422);
        } catch (Exception $e) {
            Log::error('updateCoupon: '.$e->getMessage());

            return response()->json(['error' => 'Error updating coupon'], 500);
        }
    }

    // ─────────────────────────────────────────────────────────────────────────
    // DELETE /admin/deleteCoupon/{id}
    // ─────────────────────────────────────────────────────────────────────────
    public function deleteCoupon(int $id)
    {
        try {
            $coupon = Coupon::find($id);
            if (! $coupon) {
                return response()->json(['error' => 'Coupon not found'], 404);
            }

            $coupon->delete();

            return response()->json(['message' => 'Coupon deleted successfully'], 200);
        } catch (Exception $e) {
            Log::error('deleteCoupon: '.$e->getMessage());

            return response()->json(['error' => 'Error deleting coupon'], 500);
        }
    }

    public function deleteCouponsBatch(Request $request)
    {
        $data = $request->validate([
            'coupon_ids' => 'required|array|list|max:500',
            'coupon_ids.*' => 'required|integer|min:1|distinct',
        ]);

        $deleted = Coupon::query()->whereKey($data['coupon_ids'])->delete();

        return response()->json([
            'deleted_count' => $deleted,
            'unavailable_count' => count($data['coupon_ids']) - $deleted,
        ]);
    }
}
