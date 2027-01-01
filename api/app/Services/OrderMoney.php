<?php

namespace App\Services;

use App\Models\Order;
use App\Models\OrderReceipt;
use App\Models\PaymentProof;
use Illuminate\Database\Query\Builder;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Money for an order that a person found in the bank. Nobody can mark an order as paid without writing how much came,
 * on which day, and the bank's own reference; one transfer counts once in the whole shop. Money may come in parts:
 * the order is paid when all of it is there, or when staff writes why less is enough. What came too much waits in the
 * list of the team until it went back.
 */
class OrderMoney
{
    public const RULES = [
        'received_tzs' => 'required|integer|min:1|max:'.Order::MOST_TZS,
        'bank_reference' => 'required|string|min:4|max:120',
        'received_on' => 'required|date_format:Y-m-d|before_or_equal:tomorrow',
        'short_reason' => 'nullable|string|min:5|max:300',
    ];

    public const MESSAGES = [
        'received_tzs.*' => 'Write how much money arrived, in whole shillings.',
        'bank_reference.*' => 'Write the reference that the bank gave this transfer.',
        'received_on.*' => 'Choose the day the money arrived. It cannot be in the future.',
        'short_reason.*' => 'Write in a few words why less money is enough.',
    ];

    /** @return array{due: int, received: int, missing: int, extra: int} whole shillings, goods only */
    public static function state(Order $order): array
    {
        $due = (int) ceil((float) $order->total_tzs);
        $rows = OrderReceipt::where('order_id', $order->id)->where('purpose', 'goods')->whereNull('voided_at');
        // Orders from before we wrote this down, and online payments, have no lines of their own.
        $received = $order->payment_status === 'paid' && (clone $rows)->doesntExist() ? $due : (int) $rows->sum('amount_tzs');

        return ['due' => $due, 'received' => $received, 'missing' => max(0, $due - $received), 'extra' => max(0, $received - $due)];
    }

    /** What the customer sees while only a part of the money is there. */
    public static function part(Order $order): ?array
    {
        $state = self::state($order);

        return $order->order_status === 'pending_payment' && $order->payment_status !== 'paid' && $state['received'] > 0
            ? ['received_tzs' => $state['received'], 'missing_tzs' => $state['missing']] : null;
    }

    /** Orders with money we should not keep: more than the order costs, or a part for an order that was cancelled. $orders is a query on `orders as o`. */
    public static function toGiveBack(Builder $orders): Builder
    {
        $sum = "(SELECT COALESCE(SUM(r.amount_tzs), 0) FROM order_receipts r WHERE r.order_id = o.id AND r.purpose = 'goods' AND r.voided_at IS NULL)";

        return $orders->where(fn ($q) => $q->where(fn ($paid) => $paid->where('o.payment_status', 'paid')->whereRaw("$sum >= o.total_tzs + 1"))
            ->orWhere(fn ($ended) => $ended->where('o.order_status', 'cancelled')->whereNotIn('o.payment_status', ['paid', 'refunded'])->whereRaw("$sum > 0")));
    }

    public static function lines(int $orderId): array
    {
        return DB::table('order_receipts as r')->leftJoin('users as u', 'u.id', '=', 'r.recorded_by_user_id')->where('r.order_id', $orderId)->orderByDesc('r.id')
            ->get(['r.id', 'r.purpose', 'r.amount_tzs', 'r.reference', 'r.moved_on', 'r.note', 'r.voided_at', 'r.created_at', 'u.name as by_name'])
            ->map(fn ($row) => ['amount_tzs' => (int) $row->amount_tzs, 'moved_on' => substr((string) $row->moved_on, 0, 10)] + (array) $row)->all();
    }

    /**
     * Money for the goods arrived.
     *
     * @param  array{received_tzs: int, bank_reference: string, received_on: string, short_reason?: ?string}  $money
     * @return array{due: int, received: int, missing: int, extra: int, paid: bool}
     */
    public function arrived(int $orderId, array $money, ?int $staffId): array
    {
        return DB::transaction(function () use ($orderId, $money, $staffId) {
            $order = Order::query()->lockForUpdate()->findOrFail($orderId);
            if ($order->payment_status === 'refunded') {
                self::refuse('This order was refunded. Its payment can no longer be changed.', 'payment_status');
            }
            $amount = (int) $money['received_tzs'];
            if ($this->write($order, 'goods', $amount, $money['bank_reference'], $money['received_on'], $staffId)) {
                $this->settle($order, $amount, $money['short_reason'] ?? null, $staffId);
            }

            return self::state($order) + ['paid' => $order->payment_status === 'paid'];
        });
    }

    /** Money went back that we should not keep: too much, or a part for an order that will not be paid. A full refund goes through RefundRecorder. */
    public function wentBack(int $orderId, array $money, ?int $staffId): array
    {
        return DB::transaction(function () use ($orderId, $money, $staffId) {
            $order = Order::query()->lockForUpdate()->findOrFail($orderId);
            $state = self::state($order);
            $most = $order->payment_status === 'paid' ? $state['extra'] : ($order->payment_status === 'refunded' ? 0 : $state['received']);
            if ((int) $money['received_tzs'] > $most) {
                self::refuse($most > 0 ? 'Only TZS '.number_format($most).' can go back here. To give back a paid order, record a refund.' : 'There is no extra money for this order.');
            }
            if ($this->write($order, 'goods', -(int) $money['received_tzs'], $money['bank_reference'], $money['received_on'], $staffId)) {
                OrderActivityService::log($order, 'money_back', null, null, null, 'TZS '.number_format((int) $money['received_tzs']), $staffId);
            }

            return self::state($order) + ['paid' => $order->payment_status === 'paid'];
        });
    }

    /** One line for one transfer. False when this very line is there already, after a double tap or a lost answer. Call it with the order locked. */
    public function write(Order $order, string $purpose, int $amount, string $reference, string $day, ?int $staffId, ?int $quoteId = null): bool
    {
        $reference = trim($reference);
        $key = self::key($reference);
        if (mb_strlen($key) < 4 || $key === self::key($order->order_number)) {
            self::refuse('Write the reference that the bank gave this transfer, not the order number.');
        }
        if ($same = OrderReceipt::with('order')->where('reference_key', $key)->first()) {
            if ($same->order_id === $order->id && $same->purpose === $purpose && $same->amount_tzs === $amount) {
                return false;
            }
            self::refuse("This transfer is already written down for order {$same->order->order_number}. If one transfer really paid for both, write “part 2” after the reference.");
        }
        try {
            OrderReceipt::create(['order_id' => $order->id, 'purpose' => $purpose, 'shipping_quote_id' => $quoteId, 'amount_tzs' => $amount, 'reference' => $reference, 'reference_key' => $key, 'moved_on' => $day, 'recorded_by_user_id' => $staffId]);
        } catch (UniqueConstraintViolationException) {
            // Somebody else wrote it down in this very moment.
            self::refuse('This transfer was just written down for another order. Load the page again and look at it.');
        }
        $words = 'TZS '.number_format(abs($amount)).', '.$reference.', '.Carbon::parse($day)->format('j M Y');
        OrderActivityService::log($order, $amount < 0 ? 'bank_out' : ($purpose === 'goods' ? 'bank_in' : 'shipping_money'), null, null, null, $words, $staffId, showToCustomer: false);

        return true;
    }

    /** The payment was marked by mistake: its lines stay to be read, but no longer count. */
    public static function takeBack(Order $order, ?int $staffId): void
    {
        OrderReceipt::where('order_id', $order->id)->where('purpose', 'goods')->whereNull('voided_at')->update(['voided_at' => now(), 'voided_by_user_id' => $staffId, 'reference_key' => null, 'updated_at' => now()]);
    }

    private function settle(Order $order, int $amount, ?string $why, ?int $staffId): void
    {
        $state = self::state($order);
        if ($order->payment_status === 'paid') {
            return;
        }
        if ($state['missing'] > 0 && blank($why)) {
            $this->onlyPart($order, $amount, $state['missing'], $staffId);

            return;
        }
        if ($state['missing'] > 0) {
            OrderReceipt::where('order_id', $order->id)->latest('id')->first()->update(['note' => trim($why)]);
            OrderActivityService::log($order, 'less_money', null, null, null, 'TZS '.number_format($state['missing']).': '.trim($why), $staffId, showToCustomer: false);
        }

        $before = $order->only(['payment_status', 'order_status']);
        app(OrderPaymentFulfillmentService::class)->fulfillPaidOrder($order, clearCart: false);
        foreach ($before as $what => $old) {
            if ($old !== $order->{$what}) {
                OrderActivityService::log($order, $what, $old, $order->{$what}, null, null, $staffId);
            }
        }
    }

    /** The customer hears what came and what is missing, and the pieces stay kept a while longer. */
    private function onlyPart(Order $order, int $amount, int $missing, ?int $staffId): void
    {
        $until = OrderStock::holdEnds();
        if ($until && $order->reserved_until?->isFuture()) {
            $order->update(['reserved_until' => $until]);
        }
        PaymentProof::where('order_id', $order->id)->where('status', 'sent')->update(['status' => 'confirmed', 'answered_by' => $staffId, 'answered_at' => now()]);
        $open = $order->order_status === 'pending_payment';
        $log = OrderActivityService::log($order, 'part_paid', null, null, null, 'TZS '.number_format($amount).' arrived. TZS '.number_format($missing).' is still missing.', $staffId, showToCustomer: $open);
        if ($open) {
            OrderMailer::queue($order->id, OrderMailer::PART_PAID, $log->id);
        }
    }

    private static function key(string $reference): string
    {
        return mb_strtoupper(preg_replace('/[^\p{L}\p{N}]+/u', '', $reference));
    }

    private static function refuse(string $why, string $field = 'bank_reference'): never
    {
        throw ValidationException::withMessages([$field => $why]);
    }
}
