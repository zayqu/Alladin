<?php

namespace App\Http\Controllers;

use App\Models\Currency;
use App\Services\ExchangeRates;
use App\Services\OrderMailer;
use App\Support\DeliveryDetails;
use Exception;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class CurrencyController extends Controller
{
    /** Public storefront + admin locale picker */
    /** The administrator accepts today's rates, including any that were held back. */
    public function refreshRates(ExchangeRates $rates)
    {
        $result = $rates->refresh(force: true);

        return $result['saved'] > 0
            ? response()->json(['message' => 'Rates updated'])
            : response()->json(['error' => 'The rate service could not be reached. Try again later.'], 502);
    }

    public function getActiveCurrencies(Request $request)
    {
        // After the reply is sent, so no customer waits for the rates.
        defer(fn () => app(ExchangeRates::class)->refreshIfDue());
        defer(fn () => app(OrderMailer::class)->retryIfDue());

        try {
            $rows = DB::table('currencies')
                ->whereNull('deleted_at')
                ->where('is_active', true)
                ->orderBy('sort_order')
                ->orderBy('code')
                ->get(['id', 'code', 'name', 'symbol', 'decimal_places', 'rate_to_tzs', 'is_active', 'is_default', 'sort_order']);

            $default = DB::table('currencies')
                ->whereNull('deleted_at')
                ->where('is_default', true)
                ->first();

            return response()->json([
                'message' => 'Currencies fetched successfully',
                'currencies' => $rows,
                'default_currency' => $default,
                'local' => self::local((string) $request->query('timezone')),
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

            $currencies = $query->orderBy('sort_order')->orderBy('code')->paginate(min(max((int) $request->input('per_page', 30), 1), 300));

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
                'auto_rate' => 'sometimes|boolean',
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
                    'auto_rate' => $data['auto_rate'] ?? true,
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
                'auto_rate' => 'sometimes|boolean',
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

                if (isset($data['rate_to_tzs']) && (float) $data['rate_to_tzs'] !== (float) $currency->rate_to_tzs) {
                    $data['rate_date'] = null;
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

    /** @return array{country: string, currency: ?string}|null */
    private static function local(string $timezone): ?array
    {
        $country = DeliveryDetails::countryCodeFromTimezone($timezone);

        return $country ? ['country' => $country, 'currency' => config('country_currencies')[$country] ?? null] : null;
    }
}
