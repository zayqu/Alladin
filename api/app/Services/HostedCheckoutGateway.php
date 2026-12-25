<?php

namespace App\Services;

use App\Models\Order;

interface HostedCheckoutGateway
{
    public function isConfigured(): bool;

    /** @return array{redirect_url: ?string, order_tracking_id: ?string, merchant_reference: string, raw: array} */
    public function submitOrder(Order $order): array;
}
