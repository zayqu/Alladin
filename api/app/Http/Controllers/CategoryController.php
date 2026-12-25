<?php

namespace App\Http\Controllers;

use App\Models\Category;
use App\Support\PublicMediaUrl;
use Exception;
use App\Support\UniqueSlug;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class CategoryController extends Controller
{
    private function enrichCategory(object $row): object
    {
        $url = PublicMediaUrl::resolve($row->image_path ?? null);
        $row->image_url = $url;
        $row->image = $url;

        return $row;
    }

    public function getCategoriesPublic(Request $request)
    {
        $request->merge(['active_only' => true]);

        return $this->getCategories($request);
    }

    public function getCategories(Request $request)
    {
        try {
            $query = DB::table('categories as c')
                ->leftJoin('categories as p', 'c.parent_id', '=', 'p.id')
                ->whereNull('c.deleted_at')
                ->select(
                    'c.*',
                    'p.name as parent_name'
                );

            if ($request->boolean('active_only')) {
                $query->where('c.is_active', true);
            }

            if ($request->filled('search')) {
                $s = '%'.$request->search.'%';
                $query->where(function ($q) use ($s) {
                    $q->where('c.name', 'like', $s)
                        ->orWhere('c.slug', 'like', $s);
                });
            }

            $perPage = min(max((int) $request->input('per_page', 50), 1), 500);
            $categories = $query->orderBy('c.sort_order')->orderBy('c.name')->paginate($perPage);
            $categories->getCollection()->transform(fn ($row) => $this->enrichCategory($row));

            return response()->json([
                'message' => 'Categories fetched successfully',
                'categories' => $categories,
            ], 200);
        } catch (Exception $e) {
            Log::error('Error fetching categories: '.$e->getMessage());

            return response()->json(['error' => 'Error fetching categories'], 500);
        }
    }

    public function addCategory(Request $request)
    {
        try {
            $data = $request->validate([
                'parent_id' => 'nullable|integer|exists:categories,id',
                'name' => 'required|string|max:191',
                'slug' => 'nullable|string|max:191',
                'description' => 'nullable|string',
                'image_path' => 'nullable|string|max:512',
                'sort_order' => 'nullable|integer|min:0',
                'is_active' => 'nullable|boolean',
            ]);

            $slug = $data['slug'] ?? null;
            if (empty($slug)) {
                $slug = $data['name'];
            }

            Category::create([
                'parent_id' => $data['parent_id'] ?? null,
                'name' => $data['name'],
                'slug' => UniqueSlug::make('categories', $slug),
                'description' => $data['description'] ?? null,
                'image_path' => $data['image_path'] ?? null,
                'sort_order' => $data['sort_order'] ?? 0,
                'is_active' => $data['is_active'] ?? true,
            ]);

            return response()->json(['message' => 'Category created successfully'], 201);
        } catch (ValidationException $e) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (Exception $e) {
            Log::error('Error creating category: '.$e->getMessage());

            return response()->json(['error' => 'Error creating category'], 500);
        }
    }

    public function updateCategory(Request $request, int $id)
    {
        try {
            $category = Category::find($id);
            if (! $category) {
                return response()->json(['error' => 'Category not found'], 404);
            }

            $data = $request->validate([
                'parent_id' => 'nullable|integer|exists:categories,id',
                'name' => 'sometimes|string|max:191',
                'slug' => 'nullable|string|max:191',
                'description' => 'nullable|string',
                'image_path' => 'nullable|string|max:512',
                'sort_order' => 'nullable|integer|min:0',
                'is_active' => 'nullable|boolean',
            ]);

            if (isset($data['name']) && empty($data['slug'])) {
                $data['slug'] = $data['name'];
            }

            if (! empty($data['slug'])) {
                $data['slug'] = UniqueSlug::make('categories', $data['slug'], $id);
            }

            $category->fill($data);
            $category->save();

            return response()->json(['message' => 'Category updated successfully'], 200);
        } catch (ValidationException $e) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (Exception $e) {
            Log::error('Error updating category: '.$e->getMessage());

            return response()->json(['error' => 'Error updating category'], 500);
        }
    }

    public function deleteCategory(int $id)
    {
        try {
            $category = Category::find($id);
            if (! $category) {
                return response()->json(['error' => 'Category not found'], 404);
            }

            $category->delete();

            return response()->json(['message' => 'Category deleted successfully'], 200);
        } catch (Exception $e) {
            Log::error('Error deleting category: '.$e->getMessage());

            return response()->json(['error' => 'Error deleting category'], 500);
        }
    }
}
