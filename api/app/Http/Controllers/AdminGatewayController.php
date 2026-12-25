<?php

namespace App\Http\Controllers;

use App\Services\CheckoutGateways;
use Exception;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\Rule;

class AdminGatewayController extends Controller
{
    public function __construct(private readonly CheckoutGateways $checkout) {}

    public function getGateways()
    {
        try {
            $rows = DB::table('payment_gateways')
                ->whereNull('deleted_at')
                ->orderBy('sort_order')
                ->orderBy('id')
                ->get();

            $out = [];
            foreach ($rows as $g) {
                $stats = DB::table('payments')
                    ->whereNull('deleted_at')
                    ->where('provider', $g->provider_code)
                    ->where('status', 'completed')
                    ->selectRaw('COUNT(*) as cnt, COALESCE(SUM(amount_tzs),0) as vol')
                    ->first();

                $out[] = [
                    'id' => $g->id,
                    'provider_code' => $g->provider_code,
                    'display_name' => $g->display_name,
                    'description' => $g->description,
                    'fee_note' => $g->fee_note,
                    'mode' => $g->mode,
                    'currency_code' => $g->currency_code,
                    'is_active' => (bool) $g->is_active,
                    'integration_status' => $this->checkout->status($g->provider_code),
                    'checkout_managed' => $this->checkout->managed(),
                    'capture_immediately' => (bool) $g->capture_immediately,
                    'sort_order' => (int) $g->sort_order,
                    'txn_count' => (int) ($stats->cnt ?? 0),
                    'volume_tzs' => (float) ($stats->vol ?? 0),
                    'updated_at' => $g->updated_at,
                ];
            }

            return response()->json([
                'message' => 'Gateways fetched',
                'gateways' => $out,
            ], 200);
        } catch (Exception $e) {
            Log::error('getGateways: '.$e->getMessage());

            return response()->json(['error' => 'Error fetching gateways'], 500);
        }
    }

    public function getGateway(int $id)
    {
        try {
            $g = DB::table('payment_gateways')
                ->whereNull('deleted_at')
                ->where('id', $id)
                ->first();

            if (! $g) {
                return response()->json(['error' => 'Not found'], 404);
            }

            $stats = DB::table('payments')
                ->whereNull('deleted_at')
                ->where('provider', $g->provider_code)
                ->where('status', 'completed')
                ->selectRaw('COUNT(*) as cnt, COALESCE(SUM(amount_tzs),0) as vol')
                ->first();

            return response()->json([
                'message' => 'Gateway fetched',
                'gateway' => [
                    'id' => $g->id,
                    'provider_code' => $g->provider_code,
                    'display_name' => $g->display_name,
                    'description' => $g->description,
                    'fee_note' => $g->fee_note,
                    'mode' => $g->mode,
                    'currency_code' => $g->currency_code,
                    'is_active' => (bool) $g->is_active,
                    'integration_status' => $this->checkout->status($g->provider_code),
                    'checkout_managed' => $this->checkout->managed(),
                    'capture_immediately' => (bool) $g->capture_immediately,
                    'sort_order' => (int) $g->sort_order,
                    'txn_count' => (int) ($stats->cnt ?? 0),
                    'volume_tzs' => (float) ($stats->vol ?? 0),
                ],
            ], 200);
        } catch (Exception $e) {
            Log::error('getGateway: '.$e->getMessage());

            return response()->json(['error' => 'Error fetching gateway'], 500);
        }
    }

    public function addGateway(Request $request)
    {
        $data = $request->validate([
            'provider_code' => 'required|string|max:64|unique:payment_gateways,provider_code',
            'display_name' => 'required|string|max:191',
            'description' => 'nullable|string|max:500',
            'fee_note' => 'nullable|string|max:191',
            'mode' => ['nullable', Rule::in(['test', 'live'])],
            'currency_code' => 'nullable|string|max:8',
            'is_active' => 'nullable|boolean',
            'capture_immediately' => 'nullable|boolean',
            'sort_order' => 'nullable|integer|min:0|max:65000',
        ]);

        if (($data['is_active'] ?? false) && ! $this->checkout->implemented($data['provider_code'])) {
            return response()->json(['error' => 'This provider requires a payment integration before activation.'], 422);
        }

        try {
            DB::table('payment_gateways')->insert([
                'provider_code' => $data['provider_code'],
                'display_name' => $data['display_name'],
                'description' => $data['description'] ?? null,
                'fee_note' => $data['fee_note'] ?? null,
                'mode' => $data['mode'] ?? 'live',
                'currency_code' => strtoupper($data['currency_code'] ?? 'TZS'),
                'is_active' => array_key_exists('is_active', $data) ? (bool) $data['is_active'] : false,
                'capture_immediately' => array_key_exists('capture_immediately', $data) ? (bool) $data['capture_immediately'] : true,
                'sort_order' => $data['sort_order'] ?? 0,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        } catch (Exception $e) {
            Log::error('addGateway: '.$e->getMessage());

            return response()->json(['error' => 'Error creating gateway'], 500);
        }

        return response()->json(['message' => 'Gateway created'], 201);
    }

    public function updateGateway(Request $request, int $id)
    {
        $gateway = DB::table('payment_gateways')->whereNull('deleted_at')->where('id', $id)->first();
        if (! $gateway) {
            return response()->json(['error' => 'Not found'], 404);
        }

        $data = $request->validate([
            'provider_code' => ['sometimes', 'string', 'max:64', Rule::unique('payment_gateways', 'provider_code')->ignore($id)],
            'display_name' => 'sometimes|string|max:191',
            'description' => 'nullable|string|max:500',
            'fee_note' => 'nullable|string|max:191',
            'mode' => ['sometimes', Rule::in(['test', 'live'])],
            'currency_code' => 'sometimes|string|max:8',
            'is_active' => 'sometimes|boolean',
            'capture_immediately' => 'sometimes|boolean',
            'sort_order' => 'sometimes|integer|min:0|max:65000',
        ]);

        if (isset($data['provider_code']) && $data['provider_code'] !== $gateway->provider_code) {
            return response()->json(['error' => 'Provider code cannot be changed because payment history uses it.'], 422);
        }

        if (($data['is_active'] ?? false) && ! $this->checkout->implemented($gateway->provider_code)) {
            return response()->json(['error' => 'This provider requires a payment integration before activation.'], 422);
        }

        $patch = [];
        foreach ([
            'provider_code', 'display_name', 'description', 'fee_note',
            'mode', 'currency_code', 'is_active', 'capture_immediately', 'sort_order',
        ] as $field) {
            if (array_key_exists($field, $data)) {
                $patch[$field] = $field === 'currency_code'
                    ? strtoupper((string) $data[$field])
                    : $data[$field];
            }
        }

        if ($patch !== []) {
            try {
                $patch['updated_at'] = now();
                DB::table('payment_gateways')->where('id', $id)->update($patch);
            } catch (Exception $e) {
                Log::error('updateGateway: '.$e->getMessage());

                return response()->json(['error' => 'Error updating gateway'], 500);
            }
        }

        return response()->json(['message' => 'Gateway updated'], 200);
    }

    public function deleteGateway(int $id)
    {
        try {
            $updated = DB::table('payment_gateways')
                ->whereNull('deleted_at')
                ->where('id', $id)
                ->update(['deleted_at' => now(), 'updated_at' => now()]);

            if (! $updated) {
                return response()->json(['error' => 'Not found'], 404);
            }

            return response()->json(['message' => 'Gateway removed'], 200);
        } catch (Exception $e) {
            Log::error('deleteGateway: '.$e->getMessage());

            return response()->json(['error' => 'Error removing gateway'], 500);
        }
    }
}
