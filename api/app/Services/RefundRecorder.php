<?php

namespace App\Services;

use App\Models\Order;
use App\Models\OrderReceipt;
use App\Models\Payment;
use App\Models\ShippingQuote;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Writes down a refund that was already made in PayPal, AzamPay or the bank. It never sends money itself,
 * so it asks for the reference of the real transfer, and only for an order that was paid.
 */
class RefundRecorder
{
    /** @param  array{shipping_refund?: ?string, shipping_refund_note?: ?string}  $shipping  what happens with shipping money that was paid apart */
    public function record(Order $order, ?string $reference, ?int $staffId, array $shipping = []): void
    {
        $reference = trim((string) $reference);
        if (mb_strlen($reference) < 4 || mb_strlen($reference) > 120) {
            throw ValidationException::withMessages(['refund_reference' => 'Enter the reference of the refund you made in PayPal, AzamPay or your bank.']);
        }

        DB::transaction(function () use ($order, $reference, $staffId, $shipping) {
            $order = Order::query()->lockForUpdate()->findOrFail($order->id);
            $label = $order->payment_status === 'refunded';
            if ($label && self::hasReference($order)) {
                throw ValidationException::withMessages(['payment_status' => 'This order already has a refund written down.']);
            }
            if (! $label && $order->payment_status !== 'paid') {
                throw ValidationException::withMessages(['payment_status' => 'Only a paid order can be refunded.']);
            }

            $this->shipping($order, $shipping, $staffId);
            $open = (int) OrderReceipt::where('order_id', $order->id)->where('purpose', 'goods')->whereNull('voided_at')->sum('amount_tzs');
            if ($open > 0) {
                OrderReceipt::create(['order_id' => $order->id, 'amount_tzs' => -$open, 'reference' => $reference, 'moved_on' => now(), 'note' => 'Refund', 'recorded_by_user_id' => $staffId]);
            }

            $oldOrderStatus = $order->order_status;
            $order->update(['payment_status' => 'refunded', 'order_status' => 'refunded']);
            app(OrderStock::class)->follow($order, $oldOrderStatus);
            Payment::query()->where('order_id', $order->id)->whereIn('status', ['completed', 'refunded'])->get()->each(fn (Payment $payment) => $payment->update([
                'status' => 'refunded',
                'raw_payload' => array_merge($payment->raw_payload ?? [], ['refund' => ['reference' => $reference, 'recorded_by' => $staffId, 'recorded_at' => now()->toIso8601String()]]),
            ]));

            if (! $label) {
                OrderActivityService::log($order, 'payment_status', 'paid', 'refunded', null, null, $staffId);
            }
            OrderActivityService::log($order, 'refund_reference', null, null, null, $reference, $staffId, showToCustomer: false);
            if ($oldOrderStatus !== 'refunded') {
                OrderActivityService::log($order, 'order_status', $oldOrderStatus, 'refunded', null, null, $staffId, showToCustomer: false);
            }
        });
    }

    /** Shipping money is never forgotten: a person says whether it went back too, or why we keep it. */
    private function shipping(Order $order, array $answer, ?int $staffId): void
    {
        ShippingQuotes::close($order);
        $quote = ShippingQuote::where('order_id', $order->id)->where('status', 'paid')->lockForUpdate()->first();
        if (! $quote || $quote->refund) {
            return;
        }
        $refund = $answer['shipping_refund'] ?? null;
        $note = trim((string) ($answer['shipping_refund_note'] ?? ''));
        $amount = 'TZS '.number_format((float) ($quote->received_tzs ?? $quote->amount_tzs));
        if (! in_array($refund, ['returned', 'kept'], true)) {
            throw ValidationException::withMessages(['shipping_refund' => "The customer also paid $amount for shipping. Say if you gave that back too."]);
        }
        if ($refund === 'kept' && mb_strlen($note) < 5) {
            throw ValidationException::withMessages(['shipping_refund_note' => 'Write why the shipping money is not given back.']);
        }
        $quote->update(['refund' => $refund, 'refund_note' => $note === '' ? null : mb_substr($note, 0, 300)]);
        OrderActivityService::log($order, 'shipping_refund', null, $refund, null, $amount.($note === '' ? '' : ': '.mb_substr($note, 0, 300)), $staffId, showToCustomer: false);
    }

    /** Older orders could be labelled refunded without any proof. */
    public static function hasReference(Order $order): bool
    {
        return DB::table('order_activity_logs')->where('order_id', $order->id)->where('activity_type', 'refund_reference')->exists();
    }
}
