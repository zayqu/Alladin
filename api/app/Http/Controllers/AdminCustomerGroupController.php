<?php

namespace App\Http\Controllers;

use App\Models\CustomerGroup;
use App\Models\User;
use Exception;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class AdminCustomerGroupController extends Controller
{
    public function getGroups(Request $request)
    {
        try {
            $rows = CustomerGroup::query()
                ->withCount(['users' => function ($q) {
                    $q->whereNull('deleted_at');
                }])
                ->orderBy('sort_order')
                ->orderBy('name')
                ->paginate(min(max((int) $request->input('per_page', 50), 1), 200));

            return response()->json(['message' => 'Groups fetched', 'groups' => $rows], 200);
        } catch (Exception $e) {
            Log::error('getGroups: '.$e->getMessage());

            return response()->json(['error' => 'Error fetching groups'], 500);
        }
    }

    public function getGroup(int $id)
    {
        try {
            $g = CustomerGroup::query()->withCount('users')->find($id);
            if (! $g) {
                return response()->json(['error' => 'Not found'], 404);
            }

            return response()->json(['message' => 'Group fetched', 'group' => $g], 200);
        } catch (Exception $e) {
            Log::error('getGroup: '.$e->getMessage());

            return response()->json(['error' => 'Error fetching group'], 500);
        }
    }

    public function addGroup(Request $request)
    {
        try {
            $data = $request->validate([
                'name' => 'required|string|max:191',
                'slug' => 'nullable|string|max:191|unique:customer_groups,slug',
                'description' => 'nullable|string|max:2000',
                'default_discount_percent' => 'nullable|numeric|min:0|max:100',
                'minimum_order_tzs' => 'nullable|numeric|min:0',
                'tax_exempt' => 'boolean',
                'free_shipping' => 'boolean',
                'sort_order' => 'nullable|integer|min:0|max:65000',
                'is_active' => 'boolean',
            ]);

            $slug = $data['slug'] ?? Str::slug($data['name']);
            if ($slug === '') {
                $slug = 'group-'.Str::lower(Str::random(8));
            }

            $group = CustomerGroup::query()->create([
                'name' => $data['name'],
                'slug' => $slug,
                'description' => $data['description'] ?? null,
                'default_discount_percent' => $data['default_discount_percent'] ?? null,
                'minimum_order_tzs' => $data['minimum_order_tzs'] ?? null,
                'tax_exempt' => $data['tax_exempt'] ?? false,
                'free_shipping' => $data['free_shipping'] ?? false,
                'sort_order' => $data['sort_order'] ?? 0,
                'is_active' => $data['is_active'] ?? true,
            ]);

            return response()->json(['message' => 'Group created', 'group' => $group], 201);
        } catch (ValidationException $e) {
            return response()->json(['message' => 'Validation failed', 'errors' => $e->errors()], 422);
        } catch (Exception $e) {
            Log::error('addGroup: '.$e->getMessage());

            return response()->json(['error' => 'Error creating group'], 500);
        }
    }

    public function updateGroup(Request $request, int $id)
    {
        try {
            $group = CustomerGroup::query()->find($id);
            if (! $group) {
                return response()->json(['error' => 'Not found'], 404);
            }

            $data = $request->validate([
                'name' => 'sometimes|string|max:191',
                'slug' => ['sometimes', 'string', 'max:191', Rule::unique('customer_groups', 'slug')->ignore($id)],
                'description' => 'nullable|string|max:2000',
                'default_discount_percent' => 'nullable|numeric|min:0|max:100',
                'minimum_order_tzs' => 'nullable|numeric|min:0',
                'tax_exempt' => 'boolean',
                'free_shipping' => 'boolean',
                'sort_order' => 'nullable|integer|min:0|max:65000',
                'is_active' => 'boolean',
            ]);

            $group->fill($data);
            $group->save();

            return response()->json(['message' => 'Group updated', 'group' => $group->fresh()], 200);
        } catch (ValidationException $e) {
            return response()->json(['message' => 'Validation failed', 'errors' => $e->errors()], 422);
        } catch (Exception $e) {
            Log::error('updateGroup: '.$e->getMessage());

            return response()->json(['error' => 'Error updating group'], 500);
        }
    }

    public function deleteGroup(int $id)
    {
        try {
            $group = CustomerGroup::query()->find($id);
            if (! $group) {
                return response()->json(['error' => 'Not found'], 404);
            }

            DB::transaction(function () use ($group) {
                User::query()->where('customer_group_id', $group->id)->update(['customer_group_id' => null]);
                $group->delete();
            });

            return response()->json(['message' => 'Group deleted'], 200);
        } catch (Exception $e) {
            Log::error('deleteGroup: '.$e->getMessage());

            return response()->json(['error' => 'Error deleting group'], 500);
        }
    }

    public function deleteCustomerGroupsBatch(Request $request)
    {
        $data = $request->validate([
            'group_ids' => 'required|array|list|max:500',
            'group_ids.*' => 'required|integer|min:1|distinct',
        ]);

        $deleted = DB::transaction(function () use ($data) {
            User::query()->whereIn('customer_group_id', $data['group_ids'])->update(['customer_group_id' => null]);

            return CustomerGroup::query()->whereKey($data['group_ids'])->delete();
        });

        return response()->json([
            'deleted_count' => $deleted,
            'unavailable_count' => count($data['group_ids']) - $deleted,
        ]);
    }
}
