<?php

namespace App\Http\Controllers;

use App\Models\StoreSetting;
use App\Services\AdminPermissionService;
use App\Support\PanelRoles;
use Exception;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class AdminPermissionController extends Controller
{
    public function __construct(private AdminPermissionService $permissions) {}

    public function getMyPermissions(Request $request)
    {
        try {
            $payload = $this->permissions->payloadForUser($request->user()->id);

            return response()->json([
                'message' => 'Permissions loaded',
                'idle_minutes' => (int) (StoreSetting::query()->value('admin_idle_minutes') ?? 120),
                ...$payload,
            ], 200);
        } catch (Exception $e) {
            Log::error('getMyPermissions: '.$e->getMessage());

            return response()->json(['error' => 'Could not load permissions'], 500);
        }
    }

    public function getPermissionCatalog()
    {
        try {
            return response()->json([
                'message' => 'Permission catalog',
                ...$this->permissions->catalog(),
            ], 200);
        } catch (Exception $e) {
            Log::error('getPermissionCatalog: '.$e->getMessage());

            return response()->json(['error' => 'Could not load catalog'], 500);
        }
    }

    public function getUserRights(int $userId)
    {
        try {
            if (! $this->isPanelUser($userId)) {
                return response()->json(['error' => 'User not found'], 404);
            }

            $rights = $this->permissions->rightsForUser($userId);

            return response()->json([
                'message' => 'User rights fetched',
                'rights' => $rights,
            ], 200);
        } catch (Exception $e) {
            Log::error('getUserRights: '.$e->getMessage());

            return response()->json(['error' => 'Could not load user rights'], 500);
        }
    }

    public function updateUserRights(Request $request, int $userId)
    {
        try {
            if (! $this->isPanelUser($userId)) {
                return response()->json(['error' => 'User not found'], 404);
            }

            if (! PanelRoles::isAdministrator($request->user()->id)) {
                return response()->json(['error' => 'Only an administrator can do this.'], 403);
            }

            $data = $request->validate([
                'rights' => ['required', 'array'],
                'rights.*.menu_id' => ['required', 'integer', 'exists:menus,id'],
                'rights.*.submenu_id' => ['nullable', 'integer', 'exists:submenus,id'],
                'rights.*.action_id' => ['required', 'integer', 'exists:actions,id'],
            ]);

            $this->permissions->syncUserRights($userId, $data['rights']);

            $payload = [
                'message' => 'User rights updated',
                'rights' => $this->permissions->rightsForUser($userId),
            ];

            if ((int) $request->user()->id === (int) $userId) {
                $payload = array_merge($payload, $this->permissions->payloadForUser($userId));
            }

            return response()->json($payload, 200);
        } catch (Exception $e) {
            Log::error('updateUserRights: '.$e->getMessage());

            return response()->json(['error' => 'Could not update user rights'], 500);
        }
    }

    private function isPanelUser(int $userId): bool
    {
        return DB::table('users as u')
            ->join('roles as r', 'r.id', '=', 'u.role_id')
            ->where('u.id', $userId)
            ->whereNull('u.deleted_at')
            ->whereIn('r.name', PanelRoles::NAMES)
            ->exists();
    }
}
