<?php

namespace App\Http\Controllers;

use App\Support\CheckoutGateways;
use App\Support\GatewayCredentials;
use Exception;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\Rule;

class AdminGatewayController extends Controller
{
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
                    'instructions' => $g->instructions,
                    'needs_instructions' => CheckoutGateways::needsInstructions($g->provider_code),
                    'credential_fields' => GatewayCredentials::describe($g->provider_code),
                    'mode' => $g->mode,
                    'currency_code' => $g->currency_code,
                    'is_active' => (bool) $g->is_active,
                    'is_integrated' => CheckoutGateways::isIntegrated($g->provider_code),
                    'is_configured' => CheckoutGateways::isConfigured($g->provider_code, $g->instructions),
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
                'integrations' => CheckoutGateways::integrations(),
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
                    'instructions' => $g->instructions,
                    'needs_instructions' => CheckoutGateways::needsInstructions($g->provider_code),
                    'credential_fields' => GatewayCredentials::describe($g->provider_code),
                    'mode' => $g->mode,
                    'currency_code' => $g->currency_code,
                    'is_active' => (bool) $g->is_active,
                    'is_integrated' => CheckoutGateways::isIntegrated($g->provider_code),
                    'is_configured' => CheckoutGateways::isConfigured($g->provider_code, $g->instructions),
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
            'provider_code' => ['required', 'string', 'max:64', Rule::unique('payment_gateways', 'provider_code')->whereNull('deleted_at')],
            'display_name' => 'required|string|max:191',
            'description' => 'nullable|string|max:500',
            'fee_note' => 'nullable|string|max:191',
            'instructions' => 'nullable|string|max:2000',
            'credentials' => 'nullable|array',
            'credentials.*' => 'nullable|string|max:500',
            'mode' => ['nullable', Rule::in(['test', 'live'])],
            'currency_code' => 'nullable|string|max:8',
            'is_active' => 'nullable|boolean',
            'capture_immediately' => 'nullable|boolean',
            'sort_order' => 'nullable|integer|min:0|max:65000',
        ]);

        try {
            // Re-adding a removed gateway revives its row (provider_code is unique in the table).
            DB::table('payment_gateways')->updateOrInsert(['provider_code' => $data['provider_code']], [
                'deleted_at' => null,
                'display_name' => $data['display_name'],
                'description' => $data['description'] ?? null,
                'fee_note' => $data['fee_note'] ?? null,
                'instructions' => $data['instructions'] ?? null,
                'credentials' => GatewayCredentials::merge($data['provider_code'], null, $data['credentials'] ?? []),
                'mode' => $data['mode'] ?? 'test',
                'currency_code' => strtoupper($data['currency_code'] ?? 'TZS'),
                // Gateways without a working integration are saved switched off, and an online one is only switched on by choice.
                'is_active' => CheckoutGateways::isIntegrated($data['provider_code']) && ($data['is_active'] ?? CheckoutGateways::needsInstructions($data['provider_code'])),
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
        $current = DB::table('payment_gateways')->whereNull('deleted_at')->where('id', $id)->first();
        if (! $current) {
            return response()->json(['error' => 'Not found'], 404);
        }

        $data = $request->validate([
            'provider_code' => ['sometimes', 'string', 'max:64', Rule::unique('payment_gateways', 'provider_code')->ignore($id)],
            'display_name' => 'sometimes|string|max:191',
            'description' => 'nullable|string|max:500',
            'fee_note' => 'nullable|string|max:191',
            'instructions' => 'nullable|string|max:2000',
            'credentials' => 'nullable|array',
            'credentials.*' => 'nullable|string|max:500',
            'mode' => ['sometimes', Rule::in(['test', 'live'])],
            'currency_code' => 'sometimes|string|max:8',
            'is_active' => 'sometimes|boolean',
            'capture_immediately' => 'sometimes|boolean',
            'sort_order' => 'sometimes|integer|min:0|max:65000',
        ]);

        $code = $data['provider_code'] ?? $current->provider_code;
        $active = (bool) ($data['is_active'] ?? $current->is_active);
        if ($active && ! CheckoutGateways::isIntegrated($code)) {
            return response()->json(['error' => 'This gateway is not connected to checkout yet, so it cannot be switched on.'], 422);
        }

        if (isset($data['mode']) && $data['mode'] !== $current->mode && ! GatewayCredentials::complete($code, $data['credentials'] ?? [])) {
            return response()->json(['error' => 'Write all '.$data['mode'].' keys too. Keys for testing and keys for real money are not the same.'], 422);
        }

        $patch = [];
        foreach ([
            'provider_code', 'display_name', 'description', 'fee_note', 'instructions',
            'mode', 'currency_code', 'is_active', 'capture_immediately', 'sort_order',
        ] as $field) {
            if (array_key_exists($field, $data)) {
                $patch[$field] = $field === 'currency_code'
                    ? strtoupper((string) $data[$field])
                    : $data[$field];
            }
        }

        if (! empty($data['credentials'])) {
            $patch['credentials'] = GatewayCredentials::merge($code, $code === $current->provider_code ? $current->credentials : null, $data['credentials']);
        }

        if ($patch !== []) {
            try {
                $patch['updated_at'] = now();
                DB::table('payment_gateways')->where('id', $id)->update($patch);
                if ($active && ! CheckoutGateways::rightMode($code)) {
                    DB::table('payment_gateways')->where('id', $id)->update(['is_active' => false]);

                    return response()->json(['error' => 'Saved, but switched off: these are keys for testing, and customers need to pay with real money.'], 422);
                }
                Log::info('Payment gateway updated', ['gateway_id' => $id, 'by_user_id' => $request->user()?->id, 'fields' => array_keys($patch)]);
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
