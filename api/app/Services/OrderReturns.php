<?php

namespace App\Services;

use App\Models\Order;
use Closure;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

/**
 * Goods that come back, or that something is wrong with. Customers and staff go through the same door: a return belongs
 * to one line of an order that was shipped, and all returns of a line together are never more than was bought.
 */
class OrderReturns
{
    /**
     * @param  Closure(object): string  $reason  gets the line of the order
     * @param  bool  $onlyOneOpen  a customer waits for the answer before sending another report
     */
    public static function add(int $orderId, int $itemId, int $quantity, Closure $reason, ?string $notes = null, ?int $staffId = null, bool $onlyOneOpen = false): int
    {
        return DB::transaction(function () use ($orderId, $itemId, $quantity, $reason, $notes, $staffId, $onlyOneOpen) {
            // Holding the order makes a double tap wait, then find the first report.
            $order = Order::query()->lockForUpdate()->findOrFail($orderId);
            if (! in_array($order->order_status, ['shipped', 'delivered'], true) && ! ($staffId && $order->dispatched_at)) {
                self::refuse($staffId ? 'These goods have not left yet, so they cannot come back. Cancel the order instead.' : 'You can report a problem once the order has been shipped.');
            }
            $item = DB::table('order_items')->where('order_id', $orderId)->where('id', $itemId)->whereNull('deleted_at')->first();
            if (! $item) {
                self::refuse('This item is not in the order.');
            }
            if ($onlyOneOpen && self::counting($itemId)->where('status', 'pending')->exists()) {
                self::refuse('You already reported this item. We are looking at it.');
            }
            self::fits($item, $quantity, null, $staffId !== null);

            $id = DB::table('order_returns')->insertGetId([
                'order_id' => $orderId,
                'order_item_id' => $item->id,
                'quantity' => $quantity,
                'product_id' => $item->product_id,
                'product_name' => Str::limit($item->product_name, 185, '…'),
                'status' => 'pending',
                'reason' => $reason($item),
                'admin_notes' => $notes,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
            if ($staffId) {
                self::log($order, $item->product_name, $quantity, null, 'pending', $staffId);
            }

            return $id;
        });
    }

    /** @param  array{status?: string, reason?: string, admin_notes?: ?string, quantity?: int}  $data */
    public static function change(int $id, array $data, ?int $staffId): void
    {
        DB::transaction(function () use ($id, $data, $staffId) {
            $return = DB::table('order_returns')->whereNull('deleted_at')->where('id', $id)->first();
            abort_unless((bool) $return, 404, 'Not found');
            $order = Order::query()->lockForUpdate()->findOrFail($return->order_id);
            // Read again: someone else may have changed it while we waited for the order.
            $return = DB::table('order_returns')->where('id', $id)->first();
            $quantity = (int) ($data['quantity'] ?? $return->quantity);
            $status = $data['status'] ?? $return->status;
            $item = $return->order_item_id ? DB::table('order_items')->where('id', $return->order_item_id)->first() : null;
            if ($item && $status !== 'rejected') {
                self::fits($item, $quantity, $id, true);
            }
            if (! $item) {
                // From before returns belonged to a line: nobody can know how many pieces it was.
                unset($data['quantity']);
            }
            DB::table('order_returns')->where('id', $id)->update($data + ['updated_at' => now()]);
            if ($status !== $return->status || ($item && $quantity !== (int) $return->quantity)) {
                self::log($order, (string) $return->product_name, $item ? $quantity : null, $return->status, $status, $staffId);
            }
        });
    }

    private static function counting(int $itemId, ?int $except = null)
    {
        return DB::table('order_returns')->where('order_item_id', $itemId)->whereNull('deleted_at')->where('status', '!=', 'rejected')->when($except, fn ($q) => $q->where('id', '!=', $except));
    }

    private static function fits(object $item, int $quantity, ?int $except, bool $staff): void
    {
        if ($quantity < 1 || $quantity > $item->quantity) {
            self::refuse($staff ? "The customer bought {$item->quantity} of this item." : "You ordered {$item->quantity} of this item.");
        }
        $left = $item->quantity - (int) self::counting($item->id, $except)->sum('quantity');
        if ($quantity > $left) {
            self::refuse(match (true) {
                $staff => $left > 0 ? "Other returns of this item exist. {$left} pieces are left." : 'All pieces of this item are already in other returns.',
                $left > 0 => "You already reported some of these. You can report {$left} more.",
                default => 'You already reported all pieces of this item.',
            });
        }
    }

    public static function log(Order $order, string $product, ?int $quantity, ?string $from, string $to, ?int $staffId): void
    {
        OrderActivityService::log($order, 'return', $from, $to, null, ($quantity ? $quantity.' × ' : '').Str::limit($product, 150, '…'), $staffId, showToCustomer: false);
    }

    private static function refuse(string $why): never
    {
        throw ValidationException::withMessages(['quantity' => $why]);
    }
}
