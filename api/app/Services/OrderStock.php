<?php

namespace App\Services;

use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\StoreSetting;
use App\Support\OrderChanged;
use Illuminate\Database\Query\Builder;
use Illuminate\Support\Facades\DB;

/**
 * Pieces are kept for an order from the moment it is placed until the hold ends, and leave the stock when it is paid.
 * Money that arrives after the hold is always accepted; when the pieces are gone by then, the order is marked
 * `stock_short` for a person to solve. Two orders can never take the same pieces.
 */
class OrderStock
{
    /**
     * Pieces kept for other people's unpaid orders.
     *
     * @return array<int, int> product id => pieces
     */
    public static function held(iterable $productIds, ?int $exceptOrder = null): array
    {
        return DB::table('order_items as oi')->join('orders as o', 'oi.order_id', '=', 'o.id')
            ->whereIn('oi.product_id', collect($productIds)->unique()->values()->all())
            ->whereNull('o.deleted_at')->whereNull('oi.deleted_at')
            ->where('o.order_status', 'pending_payment')->where('o.payment_status', '!=', 'paid')
            ->where('o.reserved_until', '>', now())
            ->when($exceptOrder, fn ($q) => $q->where('o.id', '!=', $exceptOrder))
            ->groupBy('oi.product_id')->selectRaw('oi.product_id, SUM(oi.quantity) as pieces')
            ->pluck('pieces', 'product_id')->map(fn ($pieces) => (int) $pieces)->all();
    }

    /** With "Show out of stock products" off, a list for customers holds only what has enough free pieces for one order. */
    public static function hideSoldOut(Builder $query, string $products): Builder
    {
        if (StoreSetting::current()->show_out_of_stock) {
            return $query;
        }
        $held = DB::table('order_items as oi')->join('orders as o', 'oi.order_id', '=', 'o.id')->whereColumn('oi.product_id', $products.'.id')
            ->whereNull('o.deleted_at')->whereNull('oi.deleted_at')->where('o.order_status', 'pending_payment')->where('o.payment_status', '!=', 'paid')
            ->where('o.reserved_until', '>', now())->selectRaw('COALESCE(SUM(oi.quantity), 0)');

        return $query->where($products.'.stock_quantity', '>', 0)
            ->whereRaw($products.'.stock_quantity - ('.$held->toSql().') >= COALESCE('.$products.'.minimum_order_quantity, 1)', $held->getBindings());
    }

    /** Shows customers only the pieces they can really order. */
    public static function showFree(iterable $rows, string $idKey = 'id'): void
    {
        $rows = collect($rows);
        $held = self::held($rows->pluck($idKey));
        foreach ($rows as $row) {
            $row->stock_quantity = max(0, (int) $row->stock_quantity - ($held[$row->{$idKey}] ?? 0));
        }
    }

    /**
     * Free pieces, with the products locked until the transaction ends. Call this before any other read in the
     * transaction: the database would otherwise show the holds as they were when it began.
     *
     * @return array<int, int> product id => pieces
     */
    public static function lockFree(iterable $productIds, ?int $exceptOrder = null): array
    {
        $stock = Product::withTrashed()->whereIn('id', collect($productIds)->unique()->sort()->values()->all())->orderBy('id')->lockForUpdate()->pluck('stock_quantity', 'id');
        $held = self::held($stock->keys(), $exceptOrder);

        return $stock->map(fn ($pieces, $id) => max(0, (int) $pieces - ($held[$id] ?? 0)))->all();
    }

    public static function holdEnds(): ?\DateTimeInterface
    {
        $days = (int) StoreSetting::current()->stock_hold_days;

        return $days > 0 ? now()->addDays($days) : null;
    }

    /** An unpaid order whose hold has ended wants to be paid after all: keep the pieces again if they are still there. */
    public function renew(Order $order): bool
    {
        return DB::transaction(function () use ($order) {
            $order = Order::query()->lockForUpdate()->findOrFail($order->id);
            if (! $order->waitsForPayment()) {
                throw new OrderChanged;
            }
            if ($order->reserved_until?->isFuture()) {
                return true;
            }
            $needed = $this->needed($order);
            $free = self::lockFree(array_keys($needed), $order->id);
            foreach ($needed as $productId => $pieces) {
                if (($free[$productId] ?? 0) < $pieces) {
                    return false;
                }
            }
            $order->update(['reserved_until' => self::holdEnds()]);

            return true;
        });
    }

    /** Takes the pieces of a paid order out of the stock. Lines that already took theirs are left alone. */
    public function take(Order $order, bool $onlyGivenBack = false): void
    {
        DB::transaction(function () use ($order, $onlyGivenBack) {
            $needed = $this->needed($order, $onlyGivenBack);
            $free = self::lockFree(array_keys($needed), $order->id);
            $short = false;
            foreach ($needed as $productId => $pieces) {
                if (($free[$productId] ?? 0) < $pieces) {
                    $short = true;

                    continue;
                }
                Product::withTrashed()->whereKey($productId)->decrement('stock_quantity', $pieces);
                OrderItem::where('order_id', $order->id)->where('product_id', $productId)->update(['stock_taken' => DB::raw('quantity')]);
            }
            $order->update(['stock_short' => $short]);
        });
    }

    /** Puts back what the order took, once. */
    public function giveBack(Order $order): void
    {
        DB::transaction(function () use ($order) {
            foreach (OrderItem::where('order_id', $order->id)->where('stock_taken', '>', 0)->orderBy('product_id')->lockForUpdate()->get() as $item) {
                Product::withTrashed()->whereKey($item->product_id)->increment('stock_quantity', $item->stock_taken);
                $item->update(['stock_taken' => 0]);
            }
            $order->update(['stock_short' => false]);
        });
    }

    /**
     * Call after the status of an order changed: goods that never left come back, and a revived order takes them again.
     * Goods that left (`dispatched_at`) only come back when a person has them in hand and raises the stock.
     */
    public function follow(Order $order, string $oldStatus): void
    {
        $ended = fn (string $status) => in_array($status, ['cancelled', 'refunded'], true);
        if ($ended($order->order_status) && ! $order->dispatched_at) {
            $this->giveBack($order);
        } elseif ($ended($oldStatus) && ! $ended($order->order_status) && $order->payment_status === 'paid') {
            $this->take($order, onlyGivenBack: true);
        }
    }

    /** @return array<int, int> product id => pieces still to take, all colours together */
    private function needed(Order $order, bool $onlyGivenBack = false): array
    {
        return OrderItem::where('order_id', $order->id)->lockForUpdate()->get()
            ->filter(fn (OrderItem $item) => $item->product_id && ($onlyGivenBack ? $item->stock_taken === 0 : ! $item->stock_taken))
            ->groupBy('product_id')->map->sum('quantity')->sortKeys()->all();
    }
}
