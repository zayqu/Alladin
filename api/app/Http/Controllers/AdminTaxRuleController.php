<?php

namespace App\Http\Controllers;

use App\Models\TaxRule;
use Exception;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\ValidationException;

class AdminTaxRuleController extends Controller
{
    public function getTaxRules(Request $request)
    {
        try {
            $rows = TaxRule::query()
                ->orderBy('priority')
                ->orderBy('name')
                ->paginate(min(max((int) $request->input('per_page', 50), 1), 200));

            return response()->json(['message' => 'Tax rules fetched', 'tax_rules' => $rows], 200);
        } catch (Exception $e) {
            Log::error('getTaxRules: '.$e->getMessage());

            return response()->json(['error' => 'Error fetching tax rules'], 500);
        }
    }

    public function getTaxRule(int $id)
    {
        try {
            $t = TaxRule::query()->find($id);
            if (! $t) {
                return response()->json(['error' => 'Not found'], 404);
            }

            return response()->json(['message' => 'Tax rule fetched', 'tax_rule' => $t], 200);
        } catch (Exception $e) {
            Log::error('getTaxRule: '.$e->getMessage());

            return response()->json(['error' => 'Error fetching tax rule'], 500);
        }
    }

    public function addTaxRule(Request $request)
    {
        try {
            $data = $request->validate([
                'name' => 'required|string|max:191',
                'region_label' => 'nullable|string|max:191',
                'country_code' => 'nullable|string|max:8',
                'rate_percent' => 'required|numeric|min:0|max:100',
                'tax_class' => 'nullable|string|max:24|in:standard,reduced,zero',
                'based_on' => 'nullable|string|max:24|in:shipping,billing,store',
                'priority' => 'nullable|integer|min:1|max:65000',
                'is_active' => 'boolean',
            ]);

            $t = TaxRule::query()->create([
                'name' => $data['name'],
                'region_label' => $data['region_label'] ?? null,
                'country_code' => $data['country_code'] ?? null,
                'rate_percent' => $data['rate_percent'],
                'tax_class' => $data['tax_class'] ?? 'standard',
                'based_on' => $data['based_on'] ?? 'shipping',
                'priority' => $data['priority'] ?? 1,
                'is_active' => $data['is_active'] ?? true,
            ]);

            return response()->json(['message' => 'Tax rule created', 'tax_rule' => $t], 201);
        } catch (ValidationException $e) {
            return response()->json(['message' => 'Validation failed', 'errors' => $e->errors()], 422);
        } catch (Exception $e) {
            Log::error('addTaxRule: '.$e->getMessage());

            return response()->json(['error' => 'Error creating tax rule'], 500);
        }
    }

    public function updateTaxRule(Request $request, int $id)
    {
        try {
            $t = TaxRule::query()->find($id);
            if (! $t) {
                return response()->json(['error' => 'Not found'], 404);
            }

            $data = $request->validate([
                'name' => 'sometimes|string|max:191',
                'region_label' => 'nullable|string|max:191',
                'country_code' => 'nullable|string|max:8',
                'rate_percent' => 'sometimes|numeric|min:0|max:100',
                'tax_class' => 'nullable|string|max:24|in:standard,reduced,zero',
                'based_on' => 'nullable|string|max:24|in:shipping,billing,store',
                'priority' => 'nullable|integer|min:1|max:65000',
                'is_active' => 'boolean',
            ]);

            $t->fill($data);
            $t->save();

            return response()->json(['message' => 'Tax rule updated', 'tax_rule' => $t->fresh()], 200);
        } catch (ValidationException $e) {
            return response()->json(['message' => 'Validation failed', 'errors' => $e->errors()], 422);
        } catch (Exception $e) {
            Log::error('updateTaxRule: '.$e->getMessage());

            return response()->json(['error' => 'Error updating tax rule'], 500);
        }
    }

    public function deleteTaxRule(int $id)
    {
        try {
            $t = TaxRule::query()->find($id);
            if (! $t) {
                return response()->json(['error' => 'Not found'], 404);
            }

            $t->delete();

            return response()->json(['message' => 'Tax rule deleted'], 200);
        } catch (Exception $e) {
            Log::error('deleteTaxRule: '.$e->getMessage());

            return response()->json(['error' => 'Error deleting tax rule'], 500);
        }
    }
}
