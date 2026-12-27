<?php

namespace App\Services;

use App\Models\Order;
use App\Models\Payment;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Writes down a refund that was already made in PayPal, AzamPay or the bank. It never sends money itself,
 * so it asks for the reference of the real transfer, and only for an order that was paid.
 */
class RefundRecorder
{
    public function record(Order $order, ?string $reference, ?int $staffId): void
    {
        $reference = trim((string) $reference);
        if (mb_strlen($reference) < 4 || mb_strlen($reference) > 120) {
            throw ValidationException::withMessages(['refund_reference' => 'Enter the reference of the refund you made in PayPal, AzamPay or your bank.']);
        }

        DB::transaction(function () use ($order, $reference, $staffId) {
            $order = Order::query()->lockForUpdate()->findOrFail($order->id);
            $label = $order->payment_status === 'refunded';
            if ($label && self::hasReference($order)) {
                throw ValidationException::withMessages(['payment_status' => 'This order already has a refund written down.']);
            }
            if (! $label && $order->payment_status !== 'paid') {
                throw ValidationException::withMessages(['payment_status' => 'Only a paid order can be refunded.']);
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

    /** Older orders could be labelled refunded without any proof. */
    public static function hasReference(Order $order): bool
    {
        return DB::table('order_activity_logs')->where('order_id', $order->id)->where('activity_type', 'refund_reference')->exists();
    }
}
