<?php

namespace App\Services;

use App\Models\Order;
use Illuminate\Support\Facades\Log;

/**
 * Selcom PAY placeholders until LIVE merchant credentials + Selcom API payloads are wired.
 * Finalize request/response signing against the current Selcom documentation (checkout or host-to-host).
 */
class SelcomGateway
{
    public function isConfigured(): bool
    {
        $base = config('services.selcom.base_url');

        return filled(env('SELCOM_API_SECRET'))
            && filled(env('SELCOM_VENDOR_TOKEN'))
            && filled($base ?? '')
            && ($base ?? '') !== 'disabled';
    }

    /** Returns Selcom redirect/checkout URL after initiating a session — stub until implemented. */
    public function startRedirectCheckout(Order $order): ?string
    {
        if (! $this->isConfigured()) {
            return null;
        }

        Log::info('SelcomCheckout stub', ['order_id' => $order->id, 'reference' => $order->order_number]);

        return null;
    }
}
