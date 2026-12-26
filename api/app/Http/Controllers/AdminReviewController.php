<?php

namespace App\Http\Controllers;

use App\Models\ProductReview;
use Exception;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\ValidationException;

class AdminReviewController extends Controller
{
    // ─────────────────────────────────────────────────────────────────────────
    // GET /admin/getReviews
    // ─────────────────────────────────────────────────────────────────────────
    public function getReviews(Request $request)
    {
        try {
            $query = DB::table('product_reviews as pr')
                ->join('products as p', 'pr.product_id', '=', 'p.id')
                ->join('users as u', 'pr.user_id', '=', 'u.id')
                ->whereNull('pr.deleted_at')
                ->select(
                    'pr.*',
                    'p.name as product_name',
                    'p.sku',
                    'u.name as customer_name',
                    'u.email as customer_email'
                );

            if ($request->has('approved')) {
                $query->where('pr.is_approved', $request->boolean('approved'));
            }

            if ($request->filled('product_id')) {
                $query->where('pr.product_id', (int) $request->product_id);
            }

            $reviews = $query->orderByDesc('pr.created_at')->paginate($request->per_page ?? 20);

            return response()->json([
                'message' => 'Reviews fetched successfully',
                'reviews' => $reviews,
            ], 200);
        } catch (Exception $e) {
            Log::error('getReviews: '.$e->getMessage());

            return response()->json(['error' => 'Error fetching reviews'], 500);
        }
    }

    public function getReview(int $id)
    {
        try {
            $review = DB::table('product_reviews as pr')
                ->join('products as p', 'pr.product_id', '=', 'p.id')
                ->join('users as u', 'pr.user_id', '=', 'u.id')
                ->whereNull('pr.deleted_at')
                ->where('pr.id', $id)
                ->select(
                    'pr.*',
                    'p.name as product_name',
                    'p.sku',
                    'u.name as customer_name',
                    'u.email as customer_email'
                )
                ->first();

            if (! $review) {
                return response()->json(['error' => 'Review not found'], 404);
            }

            return response()->json([
                'message' => 'Review fetched successfully',
                'review' => $review,
            ], 200);
        } catch (Exception $e) {
            Log::error('getReview: '.$e->getMessage());

            return response()->json(['error' => 'Error fetching review'], 500);
        }
    }

    public function updateReview(Request $request, int $id)
    {
        try {
            $review = ProductReview::find($id);
            if (! $review) {
                return response()->json(['error' => 'Review not found'], 404);
            }

            $data = $request->validate([
                'rating' => 'sometimes|integer|min:1|max:5',
                'title' => 'nullable|string|max:191',
                'body' => 'nullable|string',
                'is_approved' => 'sometimes|boolean',
            ]);

            $review->fill($data);
            $review->save();

            return response()->json(['message' => 'Review updated successfully', 'review' => $review], 200);
        } catch (ValidationException $e) {
            return response()->json(['message' => 'Validation failed', 'errors' => $e->errors()], 422);
        } catch (Exception $e) {
            Log::error('updateReview: '.$e->getMessage());

            return response()->json(['error' => 'Error updating review'], 500);
        }
    }

    // ─────────────────────────────────────────────────────────────────────────
    // POST /admin/approveReview/{id}
    // ─────────────────────────────────────────────────────────────────────────
    public function approveReview(int $id)
    {
        try {
            $review = ProductReview::find($id);
            if (! $review) {
                return response()->json(['error' => 'Review not found'], 404);
            }

            $review->is_approved = true;
            $review->save();

            return response()->json(['message' => 'Review approved'], 200);
        } catch (Exception $e) {
            Log::error('approveReview: '.$e->getMessage());

            return response()->json(['error' => 'Error approving review'], 500);
        }
    }

    // ─────────────────────────────────────────────────────────────────────────
    // DELETE /admin/deleteReview/{id}
    // ─────────────────────────────────────────────────────────────────────────
    public function deleteReview(int $id)
    {
        try {
            $review = ProductReview::find($id);
            if (! $review) {
                return response()->json(['error' => 'Review not found'], 404);
            }

            $review->delete();

            return response()->json(['message' => 'Review deleted successfully'], 200);
        } catch (Exception $e) {
            Log::error('deleteReview: '.$e->getMessage());

            return response()->json(['error' => 'Error deleting review'], 500);
        }
    }

    public function deleteReviewsBatch(Request $request)
    {
        $data = $request->validate([
            'review_ids' => 'required|array|list|max:500',
            'review_ids.*' => 'required|integer|min:1|distinct',
        ]);

        $deleted = ProductReview::query()->whereKey($data['review_ids'])->delete();

        return response()->json([
            'deleted_count' => $deleted,
            'unavailable_count' => count($data['review_ids']) - $deleted,
        ]);
    }
}
