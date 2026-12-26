<?php

namespace App\Services;

use App\Mail\ShippingQuoteMail;
use App\Models\Order;
use App\Models\ShippingQuote;
use App\Support\CheckoutGateways;
use App\Support\PanelRoles;
use App\Support\ShippingChoice;
use Illuminate\Database\Query\Builder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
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
        $quote = ShippingQuote::where('order_id', $orderId)->where('status', '!=', 'withdrawn')->latest('id')->with('order')->first();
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
            'reference' => self::reference($quote->order),
            'instructions' => $state === 'accepted' ? CheckoutGateways::instructions('manual_transfer') : null,
            'paid_at' => $quote->paid_at?->toIso8601String(),
        ];
    }

    /** Differs from the reference of the goods, so the owner knows which money arrived. */
    public static function reference(Order $order): string
    {
        return $order->order_number.'-S';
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
            if (ShippingQuote::where('order_id', $order->id)->where('status', 'paid')->exists()) {
                $this->refuse('Shipping for this order is already paid.');
            }
            ShippingQuote::where('order_id', $order->id)->where('status', '!=', 'withdrawn')->update(['status' => 'withdrawn', 'updated_at' => now()]);
            $quote = ShippingQuote::create([
                'order_id' => $order->id, 'amount_tzs' => $amountTzs, 'note' => $note,
                'valid_until' => now()->addDays($days)->toDateString(), 'status' => 'offered', 'created_by_user_id' => $staffId,
            ]);
            $this->log($order, $quote, $staffId);

            return $quote;
        });
        $this->mail($quote, $quote->order->customer_email ?: $quote->order->user?->email, false);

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
            $this->mail($quote, PanelRoles::administratorEmails(), true);
        }

        return $quote;
    }

    public function markPaid(int $orderId, int $quoteId, ?int $staffId): void
    {
        DB::transaction(function () use ($orderId, $quoteId, $staffId) {
            $order = $this->lock($orderId);
            $quote = $this->find($order, $quoteId);
            if (! in_array($quote->status, ['offered', 'accepted'], true)) {
                $this->refuse('Only an open shipping price can be marked as paid.');
            }
            $quote->update(['status' => 'paid', 'paid_at' => now()]);
            $this->log($order, $quote, $staffId);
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
            ->where('o.order_status', 'processing')
            // Older orders may hold a shipping fee that was paid with the goods.
            ->where('o.shipping_fee_tzs', 0)
            ->whereNotExists(fn ($q) => $q->selectRaw('1')->from('order_shipping_quotes as sq')->whereColumn('sq.order_id', 'o.id')
                ->where(fn ($open) => $open->whereIn('sq.status', ['accepted', 'paid'])
                    ->orWhere(fn ($offer) => $offer->where('sq.status', 'offered')->where('sq.valid_until', '>=', now()->toDateString()))));
    }

    /** Prepared orders with nothing left to pay to us: shipping is paid, or the customer's own agent ships. */
    public static function readyToShip(Builder $orders): Builder
    {
        return $orders->where('o.order_status', 'processing')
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

    /** Best effort: a mail problem never undoes the price. */
    private function mail(ShippingQuote $quote, string|array|null $to, bool $forOwner): void
    {
        if (! $to) {
            return;
        }
        try {
            Mail::mailer(config('mail.default') === 'log' ? 'sendmail' : null)->to($to)->send(new ShippingQuoteMail($quote, $forOwner));
        } catch (\Throwable $e) {
            Log::error('Shipping price email failed: '.$e->getMessage(), ['order_id' => $quote->order_id]);
        }
    }
}
