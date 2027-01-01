<?php

namespace App\Services;

use App\Models\Order;
use App\Models\ShippingQuote;
use App\Support\CheckoutGateways;
use App\Support\ShippingChoice;
use Illuminate\Database\Query\Builder;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * The shipping price of an order: offered after packing, answered by the customer, paid apart from the goods.
 * offered → accepted → paid, or declined, expired, withdrawn. A new price replaces the one before it.
 */
class ShippingQuotes
{
    /** The price that counts now, as the customer and the admin see it. */
    public static function current(int $orderId): ?array
    {
        $quote = ShippingQuote::where('order_id', $orderId)->where('status', '!=', 'withdrawn')->latest('id')->first();
        if (! $quote) {
            return null;
        }
        $state = $quote->state();

        return [
            'id' => $quote->id,
            'amount_tzs' => $quote->amount_tzs,
            'note' => $quote->note,
            'valid_until' => $quote->valid_until->toDateString(),
            'status' => $state,
            'reference' => $quote->reference,
            'instructions' => $state === 'accepted' ? CheckoutGateways::instructions('manual_transfer') : null,
            'paid_at' => $quote->paid_at?->toIso8601String(),
            'refund' => $quote->refund,
            'received_tzs' => $quote->received_tzs,
        ];
    }

    /** Every price ever sent, for the staff: late money may carry the reference of an older one. */
    public static function all(int $orderId): array
    {
        return ShippingQuote::where('order_id', $orderId)->latest('id')->get()->map(fn (ShippingQuote $quote) => [
            'id' => $quote->id, 'reference' => $quote->reference, 'amount_tzs' => $quote->amount_tzs, 'status' => $quote->state(), 'created_at' => $quote->created_at?->toIso8601String(),
            'received_tzs' => $quote->received_tzs, 'bank_reference' => $quote->bank_reference, 'refund' => $quote->refund, 'refund_note' => $quote->refund_note,
        ])->all();
    }

    /** Differs from the reference of the goods and from every earlier price, so the owner knows which money arrived. */
    private static function newReference(Order $order): string
    {
        $before = ShippingQuote::where('order_id', $order->id)->count();

        return $order->order_number.'-S'.($before ? $before + 1 : '');
    }

    /** The order was cancelled or refunded: nobody may pay for its shipping any more. Call it with the order locked. */
    public static function close(Order $order): void
    {
        ShippingQuote::where('order_id', $order->id)->whereIn('status', ['offered', 'accepted'])->update(['status' => 'withdrawn', 'updated_at' => now()]);
    }

    public function offer(int $orderId, int $amountTzs, ?string $note, int $days, ?int $staffId): ShippingQuote
    {
        $quote = DB::transaction(function () use ($orderId, $amountTzs, $note, $days, $staffId) {
            $order = $this->lock($orderId);
            if ($order->shipping_by !== ShippingChoice::ALLADIN) {
                $this->refuse('The customer’s own agent ships this order, so it needs no shipping price.');
            }
            if ($order->payment_status !== 'paid' || $order->order_status === 'cancelled') {
                $this->refuse('Send a shipping price once the goods are paid.');
            }
            if ($order->stock_short) {
                $this->refuse('There are not enough pieces for this order. Get them first, then send the shipping price.');
            }
            if (ShippingQuote::where('order_id', $order->id)->where('status', 'paid')->exists()) {
                $this->refuse('Shipping for this order is already paid.');
            }
            ShippingQuote::where('order_id', $order->id)->where('status', '!=', 'withdrawn')->update(['status' => 'withdrawn', 'updated_at' => now()]);
            $quote = ShippingQuote::create([
                'reference' => self::newReference($order),
                'order_id' => $order->id, 'amount_tzs' => $amountTzs, 'note' => $note,
                'valid_until' => now()->addDays($days)->toDateString(), 'status' => 'offered', 'created_by_user_id' => $staffId,
            ]);
            $this->log($order, $quote, $staffId);

            return $quote;
        });
        OrderMailer::queue($orderId, OrderMailer::SHIPPING_PRICE, $quote->id);
        CustomerNotices::shippingPrice($quote);

        return $quote;
    }

    public function answer(int $orderId, int $quoteId, bool $accept, int $customerId): ShippingQuote
    {
        $quote = DB::transaction(function () use ($orderId, $quoteId, $accept, $customerId) {
            $order = $this->lock($orderId);
            $quote = $this->find($order, $quoteId);
            $wanted = $accept ? 'accepted' : 'declined';
            if ($quote->status === $wanted) {
                return $quote;
            }
            if ($quote->state() !== 'offered' || $order->order_status === 'cancelled') {
                $this->refuse('This shipping price is no longer valid. Refresh the page or message us for a new one.');
            }
            $quote->update(['status' => $wanted, 'answered_at' => now()]);
            $this->log($order, $quote, $customerId);

            return $quote;
        });
        if ($quote->wasChanged('status')) {
            OrderMailer::queue($orderId, OrderMailer::SHIPPING_ANSWER, $quote->id);
        }

        return $quote;
    }

    /**
     * The customer takes an own agent after all. Not once a price is accepted: that money may be on its way.
     *
     * @param  array<string, ?string>  $agent  checked by ShippingChoice
     */
    public function useOwnAgent(int $orderId, array $agent, int $customerId): void
    {
        DB::transaction(function () use ($orderId, $agent, $customerId) {
            $order = $this->lock($orderId);
            if ($order->shipping_by === ShippingChoice::OWN_AGENT) {
                $this->refuse('This order already goes to your own agent.');
            }
            if (! in_array($order->order_status, ['pending_payment', 'awaiting_fulfillment', 'processing'], true) || (float) $order->shipping_fee_tzs > 0
                || ShippingQuote::where('order_id', $order->id)->whereIn('status', ['accepted', 'paid'])->exists()) {
                $this->refuse('This can no longer be changed here. Write to us about this order.');
            }
            self::close($order);
            ShippingAgents::close($order);
            $before = implode(', ', array_filter([$order->shipping_address_line1, $order->shipping_city, $order->shipping_region, $order->shipping_country]));
            $order->update($agent + ['shipping_by' => ShippingChoice::OWN_AGENT, 'shipping_speed' => null]);
            OrderActivityService::log($order, 'own_agent', null, null, null, $agent['agent_name'], $customerId);
            OrderActivityService::log($order, 'delivery_address', null, null, null, 'Address before: '.$before, $customerId, showToCustomer: false);
        });
    }

    /** @param  int  $received  what really arrived in the bank account */
    public function markPaid(int $orderId, int $quoteId, int $received, string $bankReference, string $day, ?int $staffId): void
    {
        DB::transaction(function () use ($orderId, $quoteId, $received, $bankReference, $day, $staffId) {
            $order = $this->lock($orderId);
            $quote = $this->find($order, $quoteId);
            if ($quote->state() !== 'accepted' || $order->payment_status !== 'paid') {
                $this->refuse('Only a shipping price that the customer accepted can be marked as paid.');
            }
            if ($received < (float) $quote->amount_tzs) {
                $this->refuse('TZS '.number_format((float) $quote->amount_tzs - $received).' is missing. Ask the customer to send the rest, or take this price back.');
            }
            app(OrderMoney::class)->write($order, 'shipping', $received, $bankReference, $day, $staffId, $quote->id);
            $quote->update(['status' => 'paid', 'paid_at' => now(), 'received_tzs' => $received, 'bank_reference' => $bankReference, 'paid_by_user_id' => $staffId]);
            $this->log($order, $quote, $staffId);
            ShippingAgents::shippingPaid($order);
        });
    }

    public function withdraw(int $orderId, int $quoteId, ?int $staffId): void
    {
        DB::transaction(function () use ($orderId, $quoteId, $staffId) {
            $order = $this->lock($orderId);
            $quote = $this->find($order, $quoteId);
            if (! in_array($quote->status, ['offered', 'accepted'], true)) {
                $this->refuse('Only an open shipping price can be taken back.');
            }
            $quote->update(['status' => 'withdrawn']);
            $this->log($order, $quote, $staffId);
        });
    }

    /** Prepared orders that Alladin ships and that have no open or paid shipping price. $orders is a query on `orders as o`. */
    public static function needingPrice(Builder $orders): Builder
    {
        return $orders->where('o.shipping_by', ShippingChoice::ALLADIN)->where('o.payment_status', 'paid')
            ->where('o.order_status', 'processing')->where('o.stock_short', false)
            // Older orders may hold a shipping fee that was paid with the goods.
            ->where('o.shipping_fee_tzs', 0)
            ->whereNotExists(fn ($q) => $q->selectRaw('1')->from('order_shipping_quotes as sq')->whereColumn('sq.order_id', 'o.id')
                ->where(fn ($open) => $open->whereIn('sq.status', ['accepted', 'paid'])
                    ->orWhere(fn ($offer) => $offer->where('sq.status', 'offered')->where('sq.valid_until', '>=', now()->toDateString()))));
    }

    /** Prepared orders with nothing left to wait for: paid, all pieces there, and shipping paid or done by the customer's own agent. Keep it equal to OrderMoves::dispatchProblem. */
    public static function readyToShip(Builder $orders): Builder
    {
        return $orders->where('o.order_status', 'processing')->where('o.payment_status', 'paid')->where('o.stock_short', false)
            // The same as Order::waitsForGoods.
            ->where(fn ($q) => $q->whereNotNull('o.goods_checked_at')->orWhereNotExists(fn ($i) => $i->selectRaw('1')->from('order_items as gi')->whereColumn('gi.order_id', 'o.id')->whereNotNull('gi.quote_id')->whereNull('gi.deleted_at')))
            ->where(fn ($q) => $q->where('o.shipping_by', ShippingChoice::OWN_AGENT)->orWhere('o.shipping_fee_tzs', '>', 0)
                ->orWhereExists(fn ($s) => $s->selectRaw('1')->from('order_shipping_quotes as sq')->whereColumn('sq.order_id', 'o.id')->where('sq.status', 'paid')));
    }

    /** Orders whose customer said yes: their shipping money should arrive in the bank. */
    public static function awaitingMoney(Builder $orders): Builder
    {
        return $orders->whereExists(fn ($q) => $q->selectRaw('1')->from('order_shipping_quotes as sq')->whereColumn('sq.order_id', 'o.id')->where('sq.status', 'accepted'));
    }

    private function lock(int $orderId): Order
    {
        return Order::lockForUpdate()->findOrFail($orderId);
    }

    private function find(Order $order, int $quoteId): ShippingQuote
    {
        return ShippingQuote::where('order_id', $order->id)->findOrFail($quoteId);
    }

    private function log(Order $order, ShippingQuote $quote, ?int $userId): void
    {
        $note = in_array($quote->status, ['offered', 'accepted', 'paid'], true) ? 'TZS '.number_format((float) $quote->amount_tzs) : null;
        OrderActivityService::log($order, 'shipping_quote', null, $quote->status, null, $note, $userId);
    }

    private function refuse(string $why): never
    {
        throw ValidationException::withMessages(['shipping' => $why]);
    }
}
