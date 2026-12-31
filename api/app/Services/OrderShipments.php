<?php

namespace App\Services;

use App\Models\Order;
use App\Models\OrderShipmentEvent;
use Illuminate\Support\Facades\DB;

/** Where the goods are: a new place, a note, a new status. The same way for staff and for shipping agents. */
class OrderShipments
{
    /** @param  array{shipping_location_id?: ?int, order_status?: ?string, note?: ?string}  $data */
    public function update(int $orderId, array $data, ?int $userId): Order
    {
        return DB::transaction(function () use ($orderId, $data, $userId) {
            $order = Order::lockForUpdate()->findOrFail($orderId);
            $before = $order->order_status;
            $place = $data['shipping_location_id'] ?? null;
            $note = $data['note'] ?? null;
            if ($place) {
                $order->current_shipping_location_id = $place;
            }
            if (! empty($data['order_status'])) {
                OrderMoves::to($order, $data['order_status']);
            } elseif ($place && $order->order_status === 'awaiting_fulfillment' && $order->payment_status === 'paid') {
                OrderMoves::to($order, 'processing');
            }
            $order->save();
            app(OrderStock::class)->follow($order, $before);

            if ($place || filled($note) || $before === $order->order_status) {
                OrderShipmentEvent::create(['order_id' => $order->id, 'shipping_location_id' => $place, 'note' => $note, 'created_by_user_id' => $userId]);
                OrderActivityService::log($order, 'shipment', null, $place ? (string) $place : null, $place, $note, $userId);
            }
            if ($before !== $order->order_status) {
                OrderActivityService::log($order, 'order_status', $before, $order->order_status, null, null, $userId);
            }

            return $order;
        });
    }
}
