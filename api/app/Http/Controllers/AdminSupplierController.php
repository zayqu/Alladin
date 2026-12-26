<?php

namespace App\Http\Controllers;

use App\Models\Supplier;
use Exception;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class AdminSupplierController extends Controller
{
    public function getSuppliers(Request $request)
    {
        try {
            $q = Supplier::query()->orderBy('company_name');

            if ($request->filled('search')) {
                $s = '%'.$request->search.'%';
                $q->where(function ($qq) use ($s) {
                    $qq->where('company_name', 'like', $s)
                        ->orWhere('code', 'like', $s)
                        ->orWhere('email', 'like', $s)
                        ->orWhere('phone', 'like', $s);
                });
            }

            $rows = $q->paginate(min(max((int) $request->input('per_page', 50), 1), 200));

            return response()->json(['message' => 'Suppliers fetched', 'suppliers' => $rows], 200);
        } catch (Exception $e) {
            Log::error('getSuppliers: '.$e->getMessage());

            return response()->json(['error' => 'Error fetching suppliers'], 500);
        }
    }

    public function getSupplier(int $id)
    {
        try {
            $s = Supplier::query()->find($id);
            if (! $s) {
                return response()->json(['error' => 'Not found'], 404);
            }

            return response()->json(['message' => 'Supplier fetched', 'supplier' => $s], 200);
        } catch (Exception $e) {
            Log::error('getSupplier: '.$e->getMessage());

            return response()->json(['error' => 'Error fetching supplier'], 500);
        }
    }

    public function addSupplier(Request $request)
    {
        try {
            $data = $request->validate([
                'code' => 'nullable|string|max:64|unique:suppliers,code',
                'company_name' => 'required|string|max:191',
                'contact_name' => 'nullable|string|max:191',
                'email' => 'nullable|email|max:191',
                'phone' => 'nullable|string|max:32',
                'address' => 'nullable|string|max:1000',
                'notes' => 'nullable|string|max:5000',
                'is_active' => 'boolean',
            ]);

            $s = Supplier::query()->create(array_merge($data, [
                'is_active' => $data['is_active'] ?? true,
            ]));

            return response()->json(['message' => 'Supplier created', 'supplier' => $s], 201);
        } catch (ValidationException $e) {
            return response()->json(['message' => 'Validation failed', 'errors' => $e->errors()], 422);
        } catch (Exception $e) {
            Log::error('addSupplier: '.$e->getMessage());

            return response()->json(['error' => 'Error creating supplier'], 500);
        }
    }

    public function updateSupplier(Request $request, int $id)
    {
        try {
            $s = Supplier::query()->find($id);
            if (! $s) {
                return response()->json(['error' => 'Not found'], 404);
            }

            $data = $request->validate([
                'code' => ['nullable', 'string', 'max:64', Rule::unique('suppliers', 'code')->ignore($id)],
                'company_name' => 'sometimes|string|max:191',
                'contact_name' => 'nullable|string|max:191',
                'email' => 'nullable|email|max:191',
                'phone' => 'nullable|string|max:32',
                'address' => 'nullable|string|max:1000',
                'notes' => 'nullable|string|max:5000',
                'is_active' => 'boolean',
            ]);

            $s->fill($data);
            $s->save();

            return response()->json(['message' => 'Supplier updated', 'supplier' => $s->fresh()], 200);
        } catch (ValidationException $e) {
            return response()->json(['message' => 'Validation failed', 'errors' => $e->errors()], 422);
        } catch (Exception $e) {
            Log::error('updateSupplier: '.$e->getMessage());

            return response()->json(['error' => 'Error updating supplier'], 500);
        }
    }

    public function deleteSupplier(int $id)
    {
        try {
            $s = Supplier::query()->find($id);
            if (! $s) {
                return response()->json(['error' => 'Not found'], 404);
            }

            $s->delete();

            return response()->json(['message' => 'Supplier deleted'], 200);
        } catch (Exception $e) {
            Log::error('deleteSupplier: '.$e->getMessage());

            return response()->json(['error' => 'Error deleting supplier'], 500);
        }
    }

    public function deleteSuppliersBatch(Request $request)
    {
        $data = $request->validate([
            'supplier_ids' => 'required|array|list|max:500',
            'supplier_ids.*' => 'required|integer|min:1|distinct',
        ]);

        $deleted = Supplier::query()->whereKey($data['supplier_ids'])->delete();

        return response()->json([
            'deleted_count' => $deleted,
            'unavailable_count' => count($data['supplier_ids']) - $deleted,
        ]);
    }
}
