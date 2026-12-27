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
 * Admin, Sourcing, Providers: the platforms stock can come from. A provider counts as connected only
 * after a real test with its own keys (testSourcingProvider), and can be switched on only then.
 * Changing the keys asks for a new test.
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
                'sort_order' => 'nullable|integer|min:0|max:65000',
            ]);

            // Re-adding a removed provider revives its row (provider_code is unique in the table).
            DB::table('sourcing_providers')->updateOrInsert(['provider_code' => $data['provider_code']], [
                'deleted_at' => null,
                'display_name' => $data['display_name'],
                'description' => $data['description'] ?? null,
                'instructions' => $data['instructions'] ?? null,
                'credentials' => SourcingProviderCredentials::merge($data['provider_code'], null, $data['credentials'] ?? []),
                'is_active' => false,
                'checked_at' => null, 'check_ok' => null, 'check_message' => null,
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
                'display_name' => 'sometimes|string|max:191',
                'description' => 'nullable|string|max:500',
                'instructions' => 'nullable|string|max:2000',
                'credentials' => 'nullable|array',
                'credentials.*' => 'nullable|string|max:500',
                'is_active' => 'sometimes|boolean',
                'sort_order' => 'sometimes|integer|min:0|max:65000',
            ]);

            if (($data['is_active'] ?? false) && ! $current->check_ok) {
                throw ValidationException::withMessages(['is_active' => ['Test the connection first. Only a provider that answers can be switched on.']]);
            }

            $patch = [];
            foreach (['display_name', 'description', 'instructions', 'is_active', 'sort_order'] as $field) {
                if (array_key_exists($field, $data)) {
                    $patch[$field] = $data[$field];
                }
            }

            if (array_filter($data['credentials'] ?? [], 'filled')) {
                $patch += ['checked_at' => null, 'check_ok' => null, 'check_message' => null];
                $patch['is_active'] = false;
                $patch['credentials'] = SourcingProviderCredentials::merge($current->provider_code, $current->credentials, $data['credentials']);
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

    public function testSourcingProvider(int $id)
    {
        $p = DB::table('sourcing_providers')->whereNull('deleted_at')->where('id', $id)->first();
        if (! $p) {
            return response()->json(['error' => 'Not found'], 404);
        }
        if (! SourcingProviders::canConnect($p->provider_code)) {
            return response()->json(['error' => 'This provider cannot be connected yet.'], 422);
        }

        $result = SourcingProviders::test($p->provider_code, $p->credentials);
        DB::table('sourcing_providers')->where('id', $id)->update([
            'checked_at' => now(), 'check_ok' => $result['ok'], 'check_message' => $result['message'],
        ]);

        return response()->json(['provider' => $this->present(DB::table('sourcing_providers')->find($id))]);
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
            'credential_fields' => SourcingProviderCredentials::describe($p->provider_code, $p->credentials),
            'can_connect' => SourcingProviders::canConnect($p->provider_code),
            'guide' => SourcingProviders::guide($p->provider_code),
            'check_ok' => $p->check_ok === null ? null : (bool) $p->check_ok,
            'check_message' => $p->check_message,
            'checked_at' => $p->checked_at,
            'is_active' => (bool) $p->is_active,
            'sort_order' => (int) $p->sort_order,
            'updated_at' => $p->updated_at,
        ];
    }
}
