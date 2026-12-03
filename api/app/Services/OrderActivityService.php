<?php

namespace App\Services;

use App\Models\Order;
use App\Models\OrderActivityLog;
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

    public static function customerActivitiesForOrder(int $orderId)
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
                'title' => self::customerTitle($row),
                'detail' => self::customerDetail($row),
                'created_at' => $row->created_at,
            ])
            ->values();
    }

    public static function customerTitle(object $row): string
    {
        return match ($row->activity_type) {
            'payment_status' => 'Payment '.self::label($row->new_value),
            'order_status' => 'Order '.self::label($row->new_value),
            'shipment' => $row->location_name
                ? 'At '.$row->location_name
                : 'Shipment update',
            default => 'Order update',
        };
    }

    public static function customerDetail(object $row): ?string
    {
        if ($row->note) {
            return $row->note;
        }

        if ($row->activity_type === 'payment_status' && $row->old_value && $row->new_value) {
            return 'Changed from '.self::label($row->old_value).' to '.self::label($row->new_value);
        }

        if ($row->activity_type === 'order_status' && $row->old_value && $row->new_value) {
            return 'Changed from '.self::label($row->old_value).' to '.self::label($row->new_value);
        }

        return null;
    }

    private static function label(?string $value): string
    {
        if (! $value) {
            return 'updated';
        }

        return str_replace('_', ' ', $value);
    }
}
