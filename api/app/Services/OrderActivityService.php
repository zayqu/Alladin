<?php

namespace App\Services;

use App\Models\Order;
use App\Models\OrderActivityLog;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

class OrderActivityService
{
    public static function log(
        Order $order,
        string $activityType,
        ?string $oldValue,
        ?string $newValue,
        ?int $shippingLocationId = null,
        ?string $note = null,
        ?int $changedByUserId = null,
        bool $showToCustomer = true,
    ): OrderActivityLog {
        return OrderActivityLog::create([
            'order_id' => $order->id,
            'activity_type' => $activityType,
            'old_value' => $oldValue,
            'new_value' => $newValue,
            'shipping_location_id' => $shippingLocationId,
            'note' => $note,
            'changed_by_user_id' => $changedByUserId,
            'show_to_customer' => $showToCustomer,
        ]);
    }

    public static function adminLogsForOrder(int $orderId)
    {
        return DB::table('order_activity_logs as l')
            ->leftJoin('users as u', 'l.changed_by_user_id', '=', 'u.id')
            ->leftJoin('shipping_locations as sl', 'l.shipping_location_id', '=', 'sl.id')
            ->where('l.order_id', $orderId)
            ->orderByDesc('l.created_at')
            ->select(
                'l.*',
                'u.name as changed_by_name',
                'u.email as changed_by_email',
                'sl.name as location_name'
            )
            ->get();
    }

    public static function customerActivitiesForOrder(int $orderId, bool $ownAgent = false)
    {
        return DB::table('order_activity_logs as l')
            ->leftJoin('shipping_locations as sl', 'l.shipping_location_id', '=', 'sl.id')
            ->where('l.order_id', $orderId)
            ->where('l.show_to_customer', true)
            ->orderByDesc('l.created_at')
            ->select(
                'l.id',
                'l.activity_type',
                'l.old_value',
                'l.new_value',
                'l.note',
                'l.created_at',
                'sl.name as location_name'
            )
            ->get()
            ->map(fn ($row) => [
                'id' => $row->id,
                'type' => $row->activity_type,
                'title' => self::customerTitle($row, $ownAgent),
                'detail' => self::customerDetail($row),
                // With its time zone, so every phone shows its own local time.
                'created_at' => Carbon::parse($row->created_at)->toIso8601String(),
            ])
            ->values();
    }

    public static function customerTitle(object $row, bool $ownAgent = false): string
    {
        return match ($row->activity_type) {
            'payment_status' => match ($row->new_value) {
                'paid' => 'Payment received',
                'refunded' => 'Payment refunded',
                default => 'Waiting for payment',
            },
            'order_status' => match ($row->new_value) {
                'pending_payment' => 'Waiting for payment',
                'awaiting_fulfillment' => 'Order confirmed',
                'processing' => 'Preparing your order',
                'shipped' => $ownAgent ? 'On the way to your agent' : 'On the way to you',
                'delivered' => $ownAgent ? 'Handed to your agent' : 'Order delivered',
                default => 'Order '.self::label($row->new_value),
            },
            'shipment' => $row->location_name ?: 'News about your order',
            'shipping_quote' => match ($row->new_value) {
                'offered' => 'Your shipping price is ready',
                'accepted' => 'You accepted the shipping price',
                'declined' => 'You refused the shipping price',
                'paid' => 'Shipping paid',
                default => 'Shipping price taken back',
            },
            'own_agent' => 'Goes to your own agent',
            'handover' => 'Photos and papers added',
            'payment_proof' => 'We could not find your payment yet',
            'part_paid' => 'A part of your money arrived',
            'money_back' => 'We sent money back to you',
            default => 'Order update',
        };
    }

    public static function customerDetail(object $row): ?string
    {
        return $row->note ?: null;
    }

    private static function label(?string $value): string
    {
        if (! $value) {
            return 'updated';
        }

        return str_replace('_', ' ', $value);
    }
}
