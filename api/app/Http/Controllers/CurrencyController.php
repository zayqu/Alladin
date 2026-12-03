<?php

namespace App\Http\Controllers;

use App\Models\Currency;
use Exception;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class CurrencyController extends Controller
{
    /** Public storefront + admin locale picker */
    public function getActiveCurrencies()
    {
        try {
            $rows = DB::table('currencies')
                ->whereNull('deleted_at')
                ->where('is_active', true)
                ->orderBy('sort_order')
                ->orderBy('code')
                ->get();

            $default = DB::table('currencies')
                ->whereNull('deleted_at')
                ->where('is_default', true)
                ->first();

            return response()->json([
                'message' => 'Currencies fetched successfully',
                'currencies' => $rows,
                'default_currency' => $default,
            ], 200);
        } catch (Exception $e) {
            Log::error('Error fetching currencies: '.$e->getMessage());

            return response()->json([
                'error' => 'Error fetching currencies',
            ], 500);
        }
    }

    public function getCurrencies(Request $request)
    {
        try {
            $query = DB::table('currencies')->whereNull('deleted_at');

            if ($request->filled('search')) {
                $s = '%'.$request->search.'%';
                $query->where(function ($q) use ($s) {
                    $q->where('code', 'like', $s)
                        ->orWhere('name', 'like', $s)
                        ->orWhere('symbol', 'like', $s);
                });
            }

            $currencies = $query->orderBy('sort_order')->orderBy('code')->paginate(30);

            return response()->json([
                'message' => 'Currencies fetched successfully',
                'currencies' => $currencies,
            ], 200);
        } catch (Exception $e) {
            Log::error('Error fetching currencies (admin): '.$e->getMessage());

            return response()->json([
                'error' => 'Error fetching currencies',
            ], 500);
        }
    }

    public function addCurrency(Request $request)
    {
        try {
            $data = $request->validate([
                'code' => 'required|string|max:12',
                'name' => 'required|string|max:128',
                'symbol' => 'required|string|max:8',
                'decimal_places' => 'nullable|integer|min:0|max:6',
                'rate_to_tzs' => 'required|numeric|min:0.000001',
                'is_active' => 'nullable|boolean',
                'is_default' => 'nullable|boolean',
                'sort_order' => 'nullable|integer|min:0',
            ]);

            DB::transaction(function () use ($data) {
                if (! empty($data['is_default'])) {
                    Currency::query()->update(['is_default' => false]);
                }

                Currency::create([
                    'code' => strtoupper($data['code']),
                    'name' => $data['name'],
                    'symbol' => $data['symbol'],
                    'decimal_places' => $data['decimal_places'] ?? 2,
                    'rate_to_tzs' => $data['rate_to_tzs'],
                    'is_active' => $data['is_active'] ?? true,
                    'is_default' => $data['is_default'] ?? false,
                    'sort_order' => $data['sort_order'] ?? 0,
                ]);
            });

            return response()->json([
                'message' => 'Currency created successfully',
            ], 201);
        } catch (Exception $e) {
            Log::error('Error creating currency: '.$e->getMessage());

            return response()->json([
                'error' => 'Error creating currency',
            ], 500);
        }
    }

    public function updateCurrency(Request $request, int $id)
    {
        try {
            $currency = Currency::find($id);
            if (! $currency) {
                return response()->json(['error' => 'Currency not found'], 404);
            }

            $data = $request->validate([
                'code' => 'sometimes|string|max:12',
                'name' => 'sometimes|string|max:128',
                'symbol' => 'sometimes|string|max:8',
                'decimal_places' => 'nullable|integer|min:0|max:6',
                'rate_to_tzs' => 'sometimes|numeric|min:0.000001',
                'is_active' => 'nullable|boolean',
                'is_default' => 'nullable|boolean',
                'sort_order' => 'nullable|integer|min:0',
            ]);

            DB::transaction(function () use ($currency, $data) {
                if (! empty($data['is_default'])) {
                    Currency::query()->where('id', '!=', $currency->id)->update(['is_default' => false]);
                }

                if (isset($data['code'])) {
                    $data['code'] = strtoupper($data['code']);
                }

                $currency->fill($data);
                $currency->save();
            });

            return response()->json([
                'message' => 'Currency updated successfully',
            ], 200);
        } catch (Exception $e) {
            Log::error('Error updating currency: '.$e->getMessage());

            return response()->json([
                'error' => 'Error updating currency',
            ], 500);
        }
    }

    public function deleteCurrency(int $id)
    {
        try {
            $currency = Currency::find($id);
            if (! $currency) {
                return response()->json(['error' => 'Currency not found'], 404);
            }

            if ($currency->is_default) {
                return response()->json([
                    'error' => 'Cannot delete the default currency. Set another currency as default first.',
                ], 422);
            }

            $currency->delete();

            return response()->json([
                'message' => 'Currency deleted successfully',
            ], 200);
        } catch (Exception $e) {
            Log::error('Error deleting currency: '.$e->getMessage());

            return response()->json([
                'error' => 'Error deleting currency',
            ], 500);
        }
    }

    public function setDefaultCurrency(Request $request)
    {
        try {
            $data = $request->validate([
                'currency_id' => 'required|integer|exists:currencies,id',
            ]);

            DB::transaction(function () use ($data) {
                Currency::query()->update(['is_default' => false]);
                Currency::where('id', $data['currency_id'])->update(['is_default' => true, 'is_active' => true]);
            });

            $row = DB::table('currencies')->where('id', $data['currency_id'])->first();

            return response()->json([
                'message' => 'Default currency updated',
                'default_currency' => $row,
            ], 200);
        } catch (Exception $e) {
            Log::error('Error setting default currency: '.$e->getMessage());

            return response()->json([
                'error' => 'Error updating default currency',
            ], 500);
        }
    }
}
