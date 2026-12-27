<?php

namespace App\Http\Controllers;

use App\Models\Category;
use App\Services\OrderStock;
use App\Support\ProductPhotos;
use App\Support\PublicMediaUrl;
use App\Support\UniqueSlug;
use Exception;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class CategoryController extends Controller
{
    /** Keeps categories two levels deep: a parent must itself have no parent. */
    private function parentIdRule(?int $ignoreId = null): array
    {
        return [
            'nullable',
            'integer',
            Rule::exists('categories', 'id')->whereNull('deleted_at')->whereNull('parent_id'),
            $ignoreId ? Rule::notIn([$ignoreId]) : 'nullable',
        ];
    }

    private function enrichCategory(object $row): object
    {
        $url = PublicMediaUrl::resolve($row->image_path ?? null);
        $row->image_url = $url;
        $row->image = $url;

        return $row;
    }

    /** A category without its own picture shows one of its products, a different one from its neighbours when it can. */
    private function useProductPhotos($categories): void
    {
        $bare = $categories->whereNull('image_url');
        $products = DB::table('products as pr')->join('categories as own', 'pr.category_id', '=', 'own.id')
            ->where('pr.status', 'active')->whereNull('pr.deleted_at')
            ->where('own.is_active', true)->whereNull('own.deleted_at')
            ->where(fn ($q) => $q->whereIn('own.id', $bare->pluck('id'))->orWhereIn('own.parent_id', $bare->pluck('id')))
            ->orderBy('pr.sort_order')->orderBy('pr.name')->orderBy('pr.id')
            ->get(['pr.id', 'own.id as category_id', 'own.parent_id']);
        // A few products of each are enough to find a photo, however many there are.
        $of = $products->groupBy('category_id');
        foreach ($products->whereNotNull('parent_id')->groupBy('parent_id') as $id => $rows) {
            $of[$id] = ($of[$id] ?? collect())->concat($rows);
        }
        $of = $of->map->take(12);
        $photos = ProductPhotos::main($of->flatten(1)->pluck('id'));
        $used = [];
        foreach ($bare as $category) {
            $choices = ($of[$category->id] ?? collect())
                ->map(fn ($p) => $photos[$p->id] ?? null)->filter();
            $photo = $choices->first(fn ($url) => ! in_array($url, $used, true)) ?? $choices->first();
            $category->image_url = $category->image = $used[] = $photo;
        }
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
                // Customers only see categories that have something to buy, in them or in a sub-category.
                $onSale = DB::table('products as pr')->join('categories as own', 'pr.category_id', '=', 'own.id')
                    ->where('pr.status', 'active')->whereNull('pr.deleted_at')
                    ->where('own.is_active', true)->whereNull('own.deleted_at')
                    ->where(fn ($q) => $q->whereColumn('own.id', 'c.id')->orWhereColumn('own.parent_id', 'c.id'));
                OrderStock::hideSoldOut($onSale, 'pr');
                $query->where('c.is_active', true)->whereExists((clone $onSale)->selectRaw('1'))
                    ->selectSub($onSale->selectRaw('COUNT(*)'), 'product_count');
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
            if ($request->boolean('active_only')) {
                $this->useProductPhotos($categories->getCollection());
            }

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
                'parent_id' => $this->parentIdRule(),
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
                'parent_id' => $this->parentIdRule($id),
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

    private function reasonToKeep(int $id): ?string
    {
        if ($count = DB::table('products')->whereNull('deleted_at')->where('category_id', $id)->count()) {
            return "This category has {$count} ".Str::plural('product', $count).'. Move them to another category first.';
        }

        return Category::where('parent_id', $id)->exists() ? 'This category has sub-categories. Delete or move them first.' : null;
    }

    public function deleteCategory(int $id)
    {
        try {
            $category = Category::find($id);
            if (! $category) {
                return response()->json(['error' => 'Category not found'], 404);
            }

            if ($message = $this->reasonToKeep($id)) {
                return response()->json(['error' => $message], 422);
            }

            $category->delete();

            return response()->json(['message' => 'Category deleted successfully'], 200);
        } catch (Exception $e) {
            Log::error('Error deleting category: '.$e->getMessage());

            return response()->json(['error' => 'Error deleting category'], 500);
        }
    }

    public function deleteCategoriesBatch(Request $request)
    {
        $data = $request->validate([
            'category_ids' => 'required|array|list|max:500',
            'category_ids.*' => 'required|integer|min:1|distinct',
        ]);

        // Products of a deleted category vanish from the shop and the admin, so a category with products stays.
        $withProducts = DB::table('products')->whereNull('deleted_at')->whereIn('category_id', $data['category_ids'])->distinct()->pluck('category_id');
        $empty = array_diff($data['category_ids'], $withProducts->all());

        // A parent goes only together with all its sub-categories, never leaving one behind.
        $parentsOfKept = Category::query()->whereIn('parent_id', $empty)->whereNotIn('id', $empty)->distinct()->pluck('parent_id');
        $toDelete = array_values(array_diff($empty, $parentsOfKept->all()));
        $deleted = $toDelete === [] ? 0 : Category::query()->whereKey($toDelete)->delete();

        return response()->json([
            'deleted_count' => $deleted,
            'unavailable_count' => count($data['category_ids']) - $deleted,
        ]);
    }
}
