<?php

namespace App\Http\Controllers;

use App\Support\SourcingProviderCredentials;
use App\Support\SourcingProviders;
use Exception;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

/**
 * Admin → Sourcing → Providers. A reference list of sourcing platforms (1688, CJdropshipping,
 * Alibaba.com, AliExpress, GullTrans, or a custom one) — modelled on AdminGatewayController, but
 * for sourcing rather than checkout. Nothing here is hardcoded to a live API: every provider is
 * saved switched off by default, and switching one on is just a marker for staff ("this is the one
 * we're using right now"), not a trigger for any outbound connection. No candidate is wired to a
 * real integration until the user approves one and that work is built separately.
 */
class AdminSourcingProviderController extends Controller
{
    public function getSourcingProviders()
    {
        try {
            $rows = DB::table('sourcing_providers')
                ->whereNull('deleted_at')
                ->orderBy('sort_order')
                ->orderBy('id')
                ->get();

            $out = $rows->map(fn ($p) => $this->present($p))->all();
            $added = array_column($out, 'provider_code');

            return response()->json([
                'message' => 'Sourcing providers fetched',
                'providers' => $out,
                'candidates' => array_values(array_filter(
                    SourcingProviders::candidates(),
                    fn ($c) => ! in_array($c['provider_code'], $added, true)
                )),
            ], 200);
        } catch (Exception $e) {
            Log::error('getSourcingProviders: '.$e->getMessage());

            return response()->json(['error' => 'Error fetching sourcing providers'], 500);
        }
    }

    public function getSourcingProvider(int $id)
    {
        try {
            $p = DB::table('sourcing_providers')->whereNull('deleted_at')->where('id', $id)->first();
            if (! $p) {
                return response()->json(['error' => 'Not found'], 404);
            }

            return response()->json([
                'message' => 'Sourcing provider fetched',
                'provider' => $this->present($p),
            ], 200);
        } catch (Exception $e) {
            Log::error('getSourcingProvider: '.$e->getMessage());

            return response()->json(['error' => 'Error fetching sourcing provider'], 500);
        }
    }

    public function addSourcingProvider(Request $request)
    {
        try {
            $data = $request->validate([
                'provider_code' => ['required', 'string', 'max:64', Rule::unique('sourcing_providers', 'provider_code')->whereNull('deleted_at')],
                'display_name' => 'required|string|max:191',
                'description' => 'nullable|string|max:500',
                'instructions' => 'nullable|string|max:2000',
                'credentials' => 'nullable|array',
                'credentials.*' => 'nullable|string|max:500',
                'is_active' => 'nullable|boolean',
                'sort_order' => 'nullable|integer|min:0|max:65000',
            ]);

            // Re-adding a removed provider revives its row (provider_code is unique in the table).
            DB::table('sourcing_providers')->updateOrInsert(['provider_code' => $data['provider_code']], [
                'deleted_at' => null,
                'display_name' => $data['display_name'],
                'description' => $data['description'] ?? null,
                'instructions' => $data['instructions'] ?? null,
                'credentials' => SourcingProviderCredentials::merge(null, $data['credentials'] ?? []),
                'is_active' => $data['is_active'] ?? false,
                'sort_order' => $data['sort_order'] ?? 0,
                'created_at' => now(),
                'updated_at' => now(),
            ]);

            return response()->json(['message' => 'Sourcing provider saved'], 201);
        } catch (ValidationException $e) {
            throw $e;
        } catch (Exception $e) {
            Log::error('addSourcingProvider: '.$e->getMessage());

            return response()->json(['error' => 'Error creating sourcing provider'], 500);
        }
    }

    public function updateSourcingProvider(Request $request, int $id)
    {
        try {
            $current = DB::table('sourcing_providers')->whereNull('deleted_at')->where('id', $id)->first();
            if (! $current) {
                return response()->json(['error' => 'Not found'], 404);
            }

            $data = $request->validate([
                'provider_code' => ['sometimes', 'string', 'max:64', Rule::unique('sourcing_providers', 'provider_code')->ignore($id)],
                'display_name' => 'sometimes|string|max:191',
                'description' => 'nullable|string|max:500',
                'instructions' => 'nullable|string|max:2000',
                'credentials' => 'nullable|array',
                'credentials.*' => 'nullable|string|max:500',
                'is_active' => 'sometimes|boolean',
                'sort_order' => 'sometimes|integer|min:0|max:65000',
            ]);

            $patch = [];
            foreach (['provider_code', 'display_name', 'description', 'instructions', 'is_active', 'sort_order'] as $field) {
                if (array_key_exists($field, $data)) {
                    $patch[$field] = $data[$field];
                }
            }

            if (! empty($data['credentials'])) {
                $patch['credentials'] = SourcingProviderCredentials::merge($current->credentials, $data['credentials']);
            }

            if ($patch !== []) {
                $patch['updated_at'] = now();
                DB::table('sourcing_providers')->where('id', $id)->update($patch);
                Log::info('Sourcing provider updated', ['provider_id' => $id, 'by_user_id' => $request->user()?->id, 'fields' => array_keys($patch)]);
            }

            return response()->json(['message' => 'Sourcing provider updated'], 200);
        } catch (ValidationException $e) {
            throw $e;
        } catch (Exception $e) {
            Log::error('updateSourcingProvider: '.$e->getMessage());

            return response()->json(['error' => 'Error updating sourcing provider'], 500);
        }
    }

    public function deleteSourcingProvider(int $id)
    {
        try {
            $updated = DB::table('sourcing_providers')
                ->whereNull('deleted_at')
                ->where('id', $id)
                ->update(['deleted_at' => now(), 'updated_at' => now()]);

            if (! $updated) {
                return response()->json(['error' => 'Not found'], 404);
            }

            return response()->json(['message' => 'Sourcing provider removed'], 200);
        } catch (Exception $e) {
            Log::error('deleteSourcingProvider: '.$e->getMessage());

            return response()->json(['error' => 'Error removing sourcing provider'], 500);
        }
    }

    private function present(object $p): array
    {
        return [
            'id' => $p->id,
            'provider_code' => $p->provider_code,
            'display_name' => $p->display_name,
            'description' => $p->description,
            'instructions' => $p->instructions,
            'credential_fields' => SourcingProviderCredentials::describe($p->credentials),
            'is_active' => (bool) $p->is_active,
            'sort_order' => (int) $p->sort_order,
            'updated_at' => $p->updated_at,
        ];
    }
}
