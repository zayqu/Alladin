<?php

namespace App\Support;

use App\Models\StoreSetting;
use Illuminate\Support\Facades\DB;

/** The way of an order: from us, where it is now, to the customer. The same line in the shop, the app and the admin. */
class OrderRoute
{
    /**
     * @param  object  $order  a row of `orders`
     * @return array{from: string, to: string, now: string, progress: float}|null none while unpaid or after the end of a cancelled order
     */
    public static function of(object $order): ?array
    {
        if ($order->payment_status !== 'paid' || ! in_array($order->order_status, ['awaiting_fulfillment', 'processing', 'shipped', 'delivered'], true)) {
            return null;
        }
        $agent = $order->shipping_by === ShippingChoice::OWN_AGENT;
        $short = (bool) ($order->stock_short ?? $order->stock_review ?? false);
        [$now, $progress] = match ($order->order_status) {
            'awaiting_fulfillment' => [$short ? 'We look for the missing pieces' : 'Order confirmed', 0.0],
            'processing' => [$short ? 'We look for the missing pieces' : 'We pack your order', 0.1],
            'delivered' => [$agent ? 'With your agent' : 'Delivered', 1.0],
            default => [$agent ? 'On the way to your agent' : 'On the way', $agent ? 0.6 : 0.3],
        };

        // Places count once the goods have left. Their order in Settings > Shipping says how far each one is.
        if ($order->order_status === 'shipped' && ! $agent && $order->current_shipping_location_id) {
            $places = DB::table('shipping_locations')->whereNull('deleted_at')->where('is_active', true)->orderBy('sort_order')->orderBy('name')->pluck('name', 'id');
            $position = $places->keys()->search((int) $order->current_shipping_location_id);
            if ($position !== false) {
                [$now, $progress] = [$places[$order->current_shipping_location_id], max(0.15, round(($position + 1) / ($places->count() + 1), 2))];
            }
        }

        return [
            'from' => StoreSetting::current()->ships_from ?: 'China',
            'to' => implode(', ', array_filter($agent ? ['Your agent'.($order->agent_name ? ' ('.$order->agent_name.')' : ''), $order->shipping_city] : [$order->shipping_city, $order->shipping_country])),
            'now' => $now,
            'progress' => $progress,
        ];
    }
}
