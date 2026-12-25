<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Support\PanelRoles;
use Exception;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class AdminUserController extends Controller
{
    public function getPanelRoles()
    {
        try {
            $roles = DB::table('roles')
                ->whereNull('deleted_at')
                ->whereIn('name', PanelRoles::NAMES)
                ->orderByRaw("CASE WHEN name = 'admin' THEN 1 WHEN name = 'manager' THEN 2 WHEN name = 'staff' THEN 3 ELSE 9 END")
                ->get(['id', 'name', 'label']);

            return response()->json([
                'message' => 'Panel roles fetched',
                'roles' => $roles,
            ], 200);
        } catch (Exception $e) {
            Log::error('getPanelRoles: '.$e->getMessage());

            return response()->json(['error' => 'Error loading roles'], 500);
        }
    }

    public function getAdminUsers(Request $request)
    {
        try {
            $query = DB::table('users as u')
                ->join('roles as r', 'u.role_id', '=', 'r.id')
                ->whereNull('u.deleted_at')
                ->whereNull('r.deleted_at')
                ->whereIn('r.name', PanelRoles::NAMES)
                ->select(
                    'u.id',
                    'u.name',
                    'u.email',
                    'u.country_code',
                    'u.phone',
                    'u.created_at',
                    'u.updated_at',
                    'r.name as role_name',
                    'r.label as role_label'
                )
                ->orderByDesc('u.id');

            if ($request->filled('search')) {
                $s = '%'.$request->search.'%';
                $query->where(function ($q) use ($s) {
                    $q->where('u.name', 'like', $s)
                        ->orWhere('u.email', 'like', $s)
                        ->orWhere('u.phone', 'like', $s);
                });
            }

            $users = $query->paginate(min(max((int) $request->input('per_page', 40), 1), 200));

            return response()->json([
                'message' => 'Staff users fetched',
                'users' => $users,
            ], 200);
        } catch (Exception $e) {
            Log::error('getAdminUsers: '.$e->getMessage());

            return response()->json(['error' => 'Error fetching users'], 500);
        }
    }

    public function getAdminUser(int $id)
    {
        try {
            $row = DB::table('users as u')
                ->join('roles as r', 'u.role_id', '=', 'r.id')
                ->whereNull('u.deleted_at')
                ->whereNull('r.deleted_at')
                ->where('u.id', $id)
                ->whereIn('r.name', PanelRoles::NAMES)
                ->select(
                    'u.id',
                    'u.name',
                    'u.email',
                    'u.country_code',
                    'u.phone',
                    'u.role_id',
                    'u.created_at',
                    'u.updated_at',
                    'r.name as role_name',
                    'r.label as role_label'
                )
                ->first();

            if (! $row) {
                return response()->json(['error' => 'Not found'], 404);
            }

            return response()->json([
                'message' => 'User fetched',
                'user' => $row,
            ], 200);
        } catch (Exception $e) {
            Log::error('getAdminUser: '.$e->getMessage());

            return response()->json(['error' => 'Error fetching user'], 500);
        }
    }

    public function addAdminUser(Request $request)
    {
        try {
            $data = $request->validate([
                'name' => 'required|string|max:191',
                'email' => 'required|email|max:191|unique:users,email',
                'password' => 'required|string|min:8|max:255',
                'role' => ['required', 'string', Rule::in(PanelRoles::NAMES)],
                'country_code' => 'nullable|string|max:16',
                'phone' => 'nullable|string|max:32',
            ]);

            if ($data['role'] === 'admin' && ! PanelRoles::isAdministrator($request->user()->id)) {
                return response()->json(['error' => 'Only an administrator can do this.'], 403);
            }

            $roleId = DB::table('roles')
                ->where('name', $data['role'])
                ->whereNull('deleted_at')
                ->value('id');

            if (! $roleId) {
                return response()->json(['error' => 'Invalid role'], 422);
            }

            User::create([
                'name' => $data['name'],
                'email' => $data['email'],
                'password' => $data['password'],
                'role_id' => $roleId,
                'country_code' => $data['country_code'] ?? null,
                'phone' => $data['phone'] ?? null,
            ]);

            return response()->json(['message' => 'Team member created'], 201);
        } catch (ValidationException $e) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (Exception $e) {
            Log::error('addAdminUser: '.$e->getMessage());

            return response()->json(['error' => 'Error creating user'], 500);
        }
    }

    public function updateAdminUser(Request $request, int $id)
    {
        try {
            /** @var User|null $user */
            $user = User::find($id);
            if (! $user) {
                return response()->json(['error' => 'Not found'], 404);
            }

            $panel = DB::table('roles')
                ->where('id', $user->role_id)
                ->whereIn('name', PanelRoles::NAMES)
                ->exists();

            if (! $panel) {
                return response()->json(['error' => 'Not found'], 404);
            }

            $data = $request->validate([
                'name' => 'sometimes|string|max:191',
                'email' => ['sometimes', 'email', 'max:191', Rule::unique('users', 'email')->ignore($id)],
                'password' => 'nullable|string|min:8|max:255',
                'role' => ['sometimes', 'string', Rule::in(PanelRoles::NAMES)],
                'country_code' => 'nullable|string|max:16',
                'phone' => 'nullable|string|max:32',
            ]);

            if ((PanelRoles::isAdministrator($id) || ($data['role'] ?? null) === 'admin') && ! PanelRoles::isAdministrator($request->user()->id)) {
                return response()->json(['error' => 'Only an administrator can do this.'], 403);
            }

            if (isset($data['role'])) {
                $roleId = DB::table('roles')
                    ->where('name', $data['role'])
                    ->whereNull('deleted_at')
                    ->value('id');
                if (! $roleId) {
                    return response()->json(['error' => 'Invalid role'], 422);
                }
                $user->role_id = $roleId;
            }

            if (isset($data['name'])) {
                $user->name = $data['name'];
            }
            if (isset($data['email'])) {
                $user->email = $data['email'];
            }
            if (! empty($data['password'])) {
                $user->password = $data['password'];
            }
            if (array_key_exists('country_code', $data)) {
                $user->country_code = $data['country_code'];
            }
            if (array_key_exists('phone', $data)) {
                $user->phone = $data['phone'];
            }

            $user->save();
            if (! empty($data['password'])) {
                $id === (int) $request->user()->id ? $request->user()->signOutOtherDevices() : $user->tokens()->delete();
            }

            return response()->json(['message' => 'Team member updated'], 200);
        } catch (ValidationException $e) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (Exception $e) {
            Log::error('updateAdminUser: '.$e->getMessage());

            return response()->json(['error' => 'Error updating user'], 500);
        }
    }

    public function deleteAdminUser(Request $request, int $id)
    {
        try {
            if ((int) $request->user()->id === $id) {
                return response()->json(['error' => 'You cannot delete your own account'], 422);
            }

            /** @var User|null $user */
            $user = User::find($id);
            if (! $user) {
                return response()->json(['error' => 'Not found'], 404);
            }

            $isPanel = DB::table('roles')
                ->where('id', $user->role_id)
                ->whereIn('name', PanelRoles::NAMES)
                ->exists();

            if (! $isPanel) {
                return response()->json(['error' => 'Not found'], 404);
            }

            if (PanelRoles::isAdministrator($id) && ! PanelRoles::isAdministrator($request->user()->id)) {
                return response()->json(['error' => 'Only an administrator can do this.'], 403);
            }

            $remaining = DB::table('users as u')
                ->join('roles as r', 'u.role_id', '=', 'r.id')
                ->whereNull('u.deleted_at')
                ->whereIn('r.name', PanelRoles::NAMES)
                ->where('u.id', '!=', $id)
                ->count();

            if ($remaining < 1) {
                return response()->json(['error' => 'Cannot remove the last admin panel account'], 422);
            }

            $user->tokens()->delete();
            $user->delete();

            return response()->json(['message' => 'Team member removed'], 200);
        } catch (Exception $e) {
            Log::error('deleteAdminUser: '.$e->getMessage());

            return response()->json(['error' => 'Error deleting user'], 500);
        }
    }
}
