<?php

namespace App\Http\Controllers;

use App\Models\Brand;
use App\Support\PublicMediaUrl;
use Exception;
use App\Support\UniqueSlug;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class BrandController extends Controller
{
    public function getBrandsPublic(Request $request)
    {
        $request->merge(['active_only' => true]);

        return $this->getBrands($request);
    }

    public function getBrands(Request $request)
    {
        try {
            $query = DB::table('brands')->whereNull('deleted_at');

            if ($request->boolean('active_only')) {
                $query->where('is_active', true);
            }

            if ($request->filled('search')) {
                $s = '%'.$request->search.'%';
                $query->where(function ($q) use ($s) {
                    $q->where('name', 'like', $s)->orWhere('slug', 'like', $s);
                });
            }

            $perPage = min(max((int) $request->input('per_page', 50), 1), 500);
            $brands = $query->orderBy('name')->paginate($perPage);

            $brands->getCollection()->transform(function ($b) {
                $b->logo_url = PublicMediaUrl::resolve($b->logo_path ?? null);

                return $b;
            });

            return response()->json([
                'message' => 'Brands fetched successfully',
                'brands' => $brands,
            ], 200);
        } catch (Exception $e) {
            Log::error('Error fetching brands: '.$e->getMessage());

            return response()->json(['error' => 'Error fetching brands'], 500);
        }
    }

    public function addBrand(Request $request)
    {
        try {
            $data = $request->validate([
                'name' => 'required|string|max:191',
                'slug' => 'nullable|string|max:191',
                'logo_path' => 'nullable|string|max:512',
                'description' => 'nullable|string',
                'is_active' => 'nullable|boolean',
            ]);

            $slug = UniqueSlug::make('brands', $data['slug'] ?? $data['name']);

            Brand::create([
                'name' => $data['name'],
                'slug' => $slug,
                'logo_path' => $data['logo_path'] ?? null,
                'description' => $data['description'] ?? null,
                'is_active' => $data['is_active'] ?? true,
            ]);

            return response()->json(['message' => 'Brand created successfully'], 201);
        } catch (ValidationException $e) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (Exception $e) {
            Log::error('Error creating brand: '.$e->getMessage());

            return response()->json(['error' => 'Error creating brand'], 500);
        }
    }

    public function updateBrand(Request $request, int $id)
    {
        try {
            $brand = Brand::find($id);
            if (! $brand) {
                return response()->json(['error' => 'Brand not found'], 404);
            }

            $data = $request->validate([
                'name' => 'sometimes|string|max:191',
                'slug' => 'nullable|string|max:191',
                'logo_path' => 'nullable|string|max:512',
                'description' => 'nullable|string',
                'is_active' => 'nullable|boolean',
            ]);

            if (isset($data['name']) && ! isset($data['slug'])) {
                $data['slug'] = $data['name'];
            }

            if (! empty($data['slug'])) {
                $data['slug'] = UniqueSlug::make('brands', $data['slug'], $id);
            }

            $brand->fill($data);
            $brand->save();

            return response()->json(['message' => 'Brand updated successfully'], 200);
        } catch (ValidationException $e) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (Exception $e) {
            Log::error('Error updating brand: '.$e->getMessage());

            return response()->json(['error' => 'Error updating brand'], 500);
        }
    }

    public function deleteBrand(int $id)
    {
        try {
            $brand = Brand::find($id);
            if (! $brand) {
                return response()->json(['error' => 'Brand not found'], 404);
            }

            if ($count = DB::table('products')->whereNull('deleted_at')->where('brand_id', $id)->count()) {
                return response()->json(['error' => "This brand has {$count} ".Str::plural('product', $count).'. Give them another brand first.'], 422);
            }

            $brand->delete();

            return response()->json(['message' => 'Brand deleted successfully'], 200);
        } catch (Exception $e) {
            Log::error('Error deleting brand: '.$e->getMessage());

            return response()->json(['error' => 'Error deleting brand'], 500);
        }
    }

    public function deleteBrandsBatch(Request $request)
    {
        $data = $request->validate([
            'brand_ids' => 'required|array|list|max:500',
            'brand_ids.*' => 'required|integer|min:1|distinct',
        ]);

        // Products of a deleted brand vanish from the shop, so a brand with products stays.
        $withProducts = DB::table('products')->whereNull('deleted_at')->whereIn('brand_id', $data['brand_ids'])->distinct()->pluck('brand_id');
        $deleted = Brand::query()->whereKey(array_diff($data['brand_ids'], $withProducts->all()))->delete();

        return response()->json([
            'deleted_count' => $deleted,
            'unavailable_count' => count($data['brand_ids']) - $deleted,
        ]);
    }
}
