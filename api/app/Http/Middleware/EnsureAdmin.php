<?php

namespace App\Http\Middleware;

use App\Support\PanelRoles;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpFoundation\Response;

class EnsureAdmin
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();
        if (! $user) {
            return response()->json(['error' => 'You are not authenticated'], 401);
        }

        $ok = DB::table('users')
            ->join('roles', 'users.role_id', '=', 'roles.id')
            ->where('users.id', $user->id)
            ->whereNull('users.deleted_at')
            ->whereNull('roles.deleted_at')
            ->whereIn('roles.name', PanelRoles::NAMES)
            ->exists();

        if (! $ok) {
            return response()->json(['error' => 'Forbidden'], 403);
        }

        return $next($request);
    }
}
