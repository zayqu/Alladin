<?php

namespace App\Http\Middleware;

use App\Services\AdminPermissionService;
use App\Support\AdminRoutePermissions;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureAdminPermission
{
    public function __construct(private AdminPermissionService $permissions) {}

    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();
        if (! $user) {
            return response()->json(['error' => 'Unauthenticated'], 401);
        }

        $segment = trim(substr($request->path(), strlen('api/v1/admin/')), '/');
        $segment = explode('/', $segment)[0] ?? '';

        if (in_array($segment, ['adminLogout', 'getMyPermissions', 'changeMyPassword'], true)) {
            return $next($request);
        }

        if (in_array($segment, ['getOrders', 'getOrder'], true)) {
            $orderScopes = ['ord-all', 'ord-pending', 'ord-shipping', 'ord-returns', 'ord-refunds'];
            $action = $segment === 'getOrder' ? 'view' : 'view';
            foreach ($orderScopes as $code) {
                if ($this->permissions->userCan($user->id, $code, $action)) {
                    return $next($request);
                }
            }

            return response()->json(['error' => 'You do not have permission to view orders.'], 403);
        }

        if ($segment === 'uploadMediaImage') {
            $mediaScopes = [
                ['cat-products', 'edit'],
                ['cat-categories', 'edit'],
                ['cat-brands', 'edit'],
                ['mkt-banners', 'edit'],
                ['set-general', 'edit'],
            ];
            foreach ($mediaScopes as [$code, $action]) {
                if ($this->permissions->userCan($user->id, $code, $action)) {
                    return $next($request);
                }
            }

            return response()->json(['error' => 'You do not have permission to upload images.'], 403);
        }

        $money = in_array($segment, ['markPaymentPaid', 'updateOrderPaymentStatus', 'recordOrderMoney', 'recordOrderMoneyBack'], true);
        if ($money || in_array($segment, ['updateOrderShipment', 'updateOrderStatus'], true)) {
            // Who only ships does not decide about money.
            $orderScopes = $money ? ['ord-all', 'ord-pending'] : ['ord-all', 'ord-pending', 'ord-shipping'];
            foreach ($orderScopes as $code) {
                if ($this->permissions->userCan($user->id, $code, 'edit')) {
                    return $next($request);
                }
            }

            return response()->json(['error' => 'You do not have permission to update orders.'], 403);
        }

        $required = AdminRoutePermissions::resolve($request);
        if ($required === null) {
            return $next($request);
        }

        [$submenuCode, $actionCode] = $required;
        if (! $this->permissions->userCan($user->id, $submenuCode, $actionCode)) {
            return response()->json([
                'error' => 'You do not have permission to perform this action.',
                'required' => ['submenu' => $submenuCode, 'action' => $actionCode],
            ], 403);
        }

        return $next($request);
    }
}
