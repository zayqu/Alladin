<?php

namespace App\Http\Middleware;

use App\Models\ShippingAgent;
use App\Support\PanelRoles;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpFoundation\Response;

/** Only people of an active shipping agent. The controller finds the agent on the request, never in what was sent. */
class EnsureShippingAgent
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();
        $agent = $user?->shipping_agent_id && DB::table('roles')->where('id', $user->role_id)->where('name', PanelRoles::AGENT)->exists()
            ? ShippingAgent::where('is_active', true)->find($user->shipping_agent_id) : null;
        if (! $agent) {
            return response()->json(['error' => 'Forbidden'], 403);
        }
        $request->attributes->set('shipping_agent', $agent);

        return $next($request);
    }
}
