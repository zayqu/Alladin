<?php

namespace App\Services;

use App\Models\BankTransfer;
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
 * on which day, and the bank's own reference; one transfer counts once in the whole shop, also when it is shared by several orders. Money may come in parts:
 * the order is paid when all of it is there, or when staff writes why less is enough. What came too much waits in the
 * list of the team until it went back.
 */
class OrderMoney
{
    public const RULES = [
        'received_tzs' => 'required|integer|min:1|max:'.Order::MOST_TZS,
        'bank_reference' => 'required|string|min:4|max:120',
        'received_on' => 'required|date_format:Y-m-d|before_or_equal:tomorrow',
        // Only when one transfer paid for more than one order: all of it, as the bank shows it.
        'transfer_tzs' => 'nullable|integer|min:1|max:'.Order::MOST_TZS,
        'short_reason' => 'nullable|string|min:5|max:300',
    ];

    public const MESSAGES = [
        'received_tzs.*' => 'Write how much money arrived, in whole shillings.',
        'bank_reference.*' => 'Write the reference that the bank gave this transfer.',
        'received_on.*' => 'Choose the day the money arrived. It cannot be in the future.',
        'transfer_tzs.*' => 'Write the whole amount of the transfer, in whole shillings.',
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
        return DB::table('order_receipts as r')->leftJoin('users as u', 'u.id', '=', 'r.recorded_by_user_id')->leftJoin('bank_transfers as t', 't.id', '=', 'r.bank_transfer_id')->where('r.order_id', $orderId)->orderByDesc('r.id')
            ->get(['r.id', 'r.purpose', 'r.amount_tzs', 'r.reference', 'r.moved_on', 'r.note', 'r.voided_at', 'r.created_at', 'u.name as by_name', 't.amount_tzs as transfer_tzs',
                DB::raw('(SELECT COALESCE(SUM(ABS(a.amount_tzs)), 0) FROM order_receipts a WHERE a.bank_transfer_id = r.bank_transfer_id AND a.voided_at IS NULL) as used_tzs')])
            ->map(fn ($row) => ['amount_tzs' => (int) $row->amount_tzs, 'transfer_tzs' => (int) $row->transfer_tzs, 'used_tzs' => (int) $row->used_tzs, 'moved_on' => substr((string) $row->moved_on, 0, 10)] + (array) $row)->all();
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
            if ($this->write($order, 'goods', $amount, $money, $staffId)) {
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
            if ($this->write($order, 'goods', -(int) $money['received_tzs'], $money, $staffId)) {
                OrderActivityService::log($order, 'money_back', null, null, null, 'TZS '.number_format((int) $money['received_tzs']), $staffId);
            }

            return self::state($order) + ['paid' => $order->payment_status === 'paid'];
        });
    }

    /**
     * What of a transfer belongs to this order. False when this very line is there already, after a double tap or a lost
     * answer. All lines of one transfer together are never more than the transfer. Call it with the order locked.
     *
     * @param  array{bank_reference: string, received_on: string, transfer_tzs?: int|string|null}  $money
     */
    public function write(Order $order, string $purpose, int $amount, array $money, ?int $staffId, ?int $quoteId = null): bool
    {
        $reference = trim($money['bank_reference']);
        $key = self::key($reference);
        if (mb_strlen($key) < 4 || $key === self::key($order->order_number)) {
            self::refuse('Write the reference that the bank gave this transfer, not the order number.');
        }
        $pieces = abs($amount);
        $whole = filled($money['transfer_tzs'] ?? null) ? (int) $money['transfer_tzs'] : null;
        $transfer = $this->transfer($key, $reference, $amount < 0 ? 'out' : 'in', max($pieces, $whole ?? 0), $money['received_on'], $staffId);

        // With a lock: a plain read would not show what somebody else wrote a second ago.
        $lines = OrderReceipt::with('order')->where('bank_transfer_id', $transfer->id)->whereNull('voided_at')->lockForUpdate()->get();
        if ($lines->contains(fn (OrderReceipt $line) => $line->order_id === $order->id && $line->purpose === $purpose && $line->amount_tzs === $amount)) {
            return false;
        }
        if ($transfer->direction !== ($amount < 0 ? 'out' : 'in')) {
            self::refuse($amount < 0 ? 'This is the reference of money that came in. Write the one of the transfer you sent.' : 'This is the reference of money that we sent back.');
        }
        $used = (int) $lines->sum(fn (OrderReceipt $line) => abs($line->amount_tzs));
        // The whole amount is only changed by writing it, or when nothing counts on it any more.
        $size = $whole ?? ($used === 0 ? $pieces : $transfer->amount_tzs);
        if ($used + $pieces > $size) {
            self::refuse($used === 0 ? 'The whole transfer cannot be less than the part for this order.'
                : 'This transfer is already written down for order '.$lines->pluck('order.order_number')->unique()->implode(', ').'. TZS '.number_format(max(0, $size - $used)).' of it is left. If it paid for more than one order, write the whole amount that the bank shows.',
                $used === 0 ? 'transfer_tzs' : 'bank_reference');
        }
        $transfer->update(['amount_tzs' => $size, 'moved_on' => $money['received_on']]);
        OrderReceipt::create(['order_id' => $order->id, 'purpose' => $purpose, 'shipping_quote_id' => $quoteId, 'bank_transfer_id' => $transfer->id, 'amount_tzs' => $amount, 'reference' => $reference, 'moved_on' => $money['received_on'], 'recorded_by_user_id' => $staffId]);

        $words = 'TZS '.number_format($pieces).($size > $pieces ? ' of TZS '.number_format($size) : '').', '.$reference.', '.Carbon::parse($money['received_on'])->format('j M Y');
        OrderActivityService::log($order, $amount < 0 ? 'bank_out' : ($purpose === 'goods' ? 'bank_in' : 'shipping_money'), null, null, null, $words, $staffId, showToCustomer: false);

        return true;
    }

    /** The transfer with this reference, locked; a new one when nobody wrote it down yet. */
    private function transfer(string $key, string $reference, string $direction, int $amount, string $day, ?int $staffId): BankTransfer
    {
        $id = BankTransfer::where('reference_key', $key)->value('id');
        if (! $id) {
            self::notWithATail($key);
            try {
                return BankTransfer::create(['direction' => $direction, 'amount_tzs' => $amount, 'reference' => $reference, 'reference_key' => $key, 'moved_on' => $day, 'recorded_by_user_id' => $staffId]);
            } catch (UniqueConstraintViolationException) {
                // Somebody else wrote it down in this very moment.
                self::refuse('This transfer was just written down for another order. Load the page again and look at it.');
            }
        }

        return BankTransfer::lockForUpdate()->findOrFail($id);
    }

    /** "FT123 part 2" is no reference of a bank: it is FT123 again, and would count the same money twice. */
    private static function notWithATail(string $key): void
    {
        preg_match_all('/(?<=\d)(?=\p{L})/u', $key, $places, PREG_OFFSET_CAPTURE);
        $starts = array_filter(array_map(fn (array $place) => substr($key, 0, $place[1]), $places[0]), fn (string $start) => mb_strlen($start) >= 4);
        if ($known = BankTransfer::whereIn('reference_key', $starts)->first()) {
            self::refuse("This looks like transfer {$known->reference} with something added. Write exactly the number of the bank. If it paid for more than one order, say so below.");
        }
    }

    /** The payment was marked by mistake: its lines stay to be read, but no longer count, and the transfer is free again. */
    public static function takeBack(Order $order, ?int $staffId): void
    {
        OrderReceipt::where('order_id', $order->id)->where('purpose', 'goods')->whereNull('voided_at')->update(['voided_at' => now(), 'voided_by_user_id' => $staffId, 'updated_at' => now()]);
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
