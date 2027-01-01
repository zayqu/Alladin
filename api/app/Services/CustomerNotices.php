<?php

namespace App\Services;

use App\Models\Conversation;
use App\Models\CustomerNotice;
use App\Models\Message;
use App\Models\Order;
use App\Models\OrderActivityLog;
use App\Models\Quote;
use App\Models\QuoteRequest;
use App\Models\ShippingQuote;
use App\Models\User;
use App\Support\ShippingChoice;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Log;

/**
 * Tells a customer what happened to an order or a price request: in the list, and on the phones that want it.
 * Messages are not copied here; the list shows the conversations with something unread.
 */
class CustomerNotices
{
    private const PAGE = 30;

    /** Order statuses worth telling. The others say the same as the payment, or the customer did it. */
    private const STATUSES = ['processing', 'shipped', 'delivered', 'cancelled'];

    /** Called for every line written into an order's history. */
    public static function fromActivity(OrderActivityLog $log): void
    {
        if (! $log->show_to_customer || ! $order = Order::find($log->order_id)) {
            return;
        }
        if ($log->activity_type === 'order_status' && $log->new_value === 'delivered') {
            OrderMailer::planReview($order);
        }
        // Nobody needs news about what they just did themselves.
        if (! $order->user_id || $log->changed_by_user_id === $order->user_id) {
            return;
        }
        $row = (object) ($log->only(['activity_type', 'new_value', 'note']) + ['location_name' => null]);
        $title = OrderActivityService::customerTitle($row, $order->shipping_by === ShippingChoice::OWN_AGENT);

        match (true) {
            $log->activity_type === 'payment_status' && $log->new_value === 'paid' => self::paid($order),
            $log->activity_type === 'payment_status' && $log->new_value === 'refunded',
            $log->activity_type === 'order_status' && in_array($log->new_value, self::STATUSES, true) => self::order($order, 'order', 'log-'.$log->id, $title, $log->note),
            $log->activity_type === 'payment_proof' => self::order($order, 'proof_rejected', 'log-'.$log->id, $title, $log->note),
            in_array($log->activity_type, ['part_paid', 'money_back'], true) => self::order($order, 'order', 'log-'.$log->id, $title, $log->note),
            $log->activity_type === 'shipping_quote' && $log->new_value === 'paid' => self::order($order, 'order', 'log-'.$log->id, $title),
            $log->activity_type === 'handover' => self::order($order, 'order', 'log-'.$log->id, $title, $log->note),
            $log->activity_type === 'shipment' && filled($log->note) => self::order($order, 'order', 'log-'.$log->id, 'Shipment update', $log->note),
            default => null,
        };
    }

    public static function paid(Order $order): void
    {
        if ($order->user_id) {
            self::order($order, 'order', "order-{$order->id}-paid", 'Payment received', match (true) {
                $order->order_status === 'cancelled' => 'This order was cancelled after payment. Message us about your money.',
                (bool) $order->stock_short => 'Some pieces are sold out right now. Open your order to see what happens.',
                default => 'We prepare your order now.',
            });
        }
    }

    /** The money came after the pieces were sold, and now they are back. */
    public static function piecesAreHere(Order $order): void
    {
        self::order($order, 'order', "order-{$order->id}-pieces-".now()->timestamp, 'Your products are here', 'All pieces of your order are back. We prepare it now.');
    }

    public static function askReview(Order $order): void
    {
        self::order($order, 'order', "order-{$order->id}-review", 'How was your order?', 'Tell other customers in one minute. Something wrong? Tell us in the same place.');
    }

    public static function shippingPrice(ShippingQuote $quote): void
    {
        self::order($quote->order, 'shipping_price', 'shipping-'.$quote->id, 'Your shipping price is ready', 'TZS '.number_format((float) $quote->amount_tzs), $quote->id);
    }

    public static function quote(Quote $quote): void
    {
        self::tell($quote->request->user_id, [
            'kind' => 'quote', 'event' => 'quote-'.$quote->id, 'quote_request_id' => $quote->quote_request_id, 'ref' => $quote->id,
            'title' => ($quote->version > 1 ? 'New price for ' : 'Your price is ready: ').$quote->request->what,
            'body' => 'TZS '.number_format($quote->unit_price_tzs).' each',
        ]);
    }

    public static function requestClosed(QuoteRequest $asked): void
    {
        self::tell($asked->user_id, [
            'kind' => 'request_closed', 'event' => 'request-'.$asked->id.'-closed', 'quote_request_id' => $asked->id, 'title' => 'Request closed: '.$asked->what, 'body' => $asked->closed_reason,
        ]);
    }

    /** Only the phones: in the list a conversation shows by itself. The words stay out of the lock screen. */
    public static function message(Message $message): void
    {
        $conversation = $message->conversation;
        PushSender::send($conversation->user_id, 'New message from Alladin', 'Open the app to read and answer.', ['type' => 'messages', 'id' => $conversation->customerKey()]);
    }

    private static function order(?Order $order, string $kind, string $event, string $title, ?string $body = null, ?int $ref = null): void
    {
        if ($order?->user_id) {
            self::tell($order->user_id, ['kind' => $kind, 'event' => $event, 'order_id' => $order->id, 'ref' => $ref, 'title' => $title, 'body' => $body]);
        }
    }

    /** News must never stop the thing it is about. */
    private static function tell(int $userId, array $notice): void
    {
        try {
            $notice['title'] = mb_strimwidth($notice['title'], 0, 190, '…');
            $notice['body'] = filled($notice['body'] ?? null) ? mb_strimwidth($notice['body'], 0, 299, '…') : null;
            $row = CustomerNotice::firstOrCreate(['user_id' => $userId, 'event' => $notice['event']], $notice);
            if ($row->wasRecentlyCreated) {
                PushSender::send($userId, $row->title, $row->body ?? ($row->order?->order_number ?? ''), self::target($row));
            }
        } catch (\Throwable $e) {
            Log::error('Notice could not be written: '.$e->getMessage(), ['user_id' => $userId, 'event' => $notice['event']]);
        }
    }

    /** Where a tap leads. */
    private static function target(CustomerNotice $row): array
    {
        return $row->quote_request_id ? ['type' => 'request', 'id' => (string) $row->quote_request_id] : ['type' => 'order', 'id' => (string) $row->order_id];
    }

    public static function unread(User $user): int
    {
        return CustomerNotice::where('user_id', $user->id)->where('id', '>', (int) $user->notices_read_id)->count();
    }

    /** The newest first. What still needs an answer is worked out now, not when it was written. */
    public static function list(User $user, ?int $before): array
    {
        $rows = CustomerNotice::where('user_id', $user->id)->when($before, fn ($q) => $q->where('id', '<', $before))
            ->with(['order', 'quoteRequest.quotes.order'])->latest('id')->limit(self::PAGE + 1)->get();
        $more = $rows->count() > self::PAGE;
        $rows = $rows->take(self::PAGE);
        $prices = ShippingQuote::whereIn('id', $rows->where('kind', 'shipping_price')->pluck('ref'))->get()->keyBy('id');

        return [
            'notices' => $rows->map(function (CustomerNotice $row) use ($user, $prices) {
                [$action, $changed] = self::now($row, $prices);

                return $row->only(['id', 'title', 'body', 'created_at']) + [
                    'about' => $row->order?->order_number ?? $row->quoteRequest?->number(),
                    'group' => $row->quote_request_id ? 'requests' : 'orders',
                    'action' => $action, 'changed' => $changed, 'new' => $row->id > $user->notices_read_id, 'target' => self::target($row),
                ];
            })->values(),
            'more' => $more,
            'conversations' => $before ? [] : self::conversations($user),
        ];
    }

    /** @return array{0: ?string, 1: ?string} what the customer can do, or what changed since */
    private static function now(CustomerNotice $row, Collection $prices): array
    {
        $order = $row->order;
        if ($row->kind === 'quote') {
            $quote = $row->quoteRequest?->quotes->firstWhere('id', $row->ref);
            $state = $row->quoteRequest?->status === 'closed' ? 'closed' : $quote?->state();

            return match ($state) {
                'offered' => ['Review, valid until '.$quote->valid_until->format('j M'), null],
                'expired' => [null, 'This price has expired'],
                'replaced' => [null, 'There is a newer price'],
                'accepted' => [null, 'You accepted this price'],
                'declined' => [null, 'You refused this price'],
                default => [null, 'This price is no longer valid'],
            };
        }
        if ($row->kind === 'shipping_price') {
            $quote = $prices[$row->ref] ?? null;

            return match ($order?->order_status === 'cancelled' ? 'withdrawn' : $quote?->state()) {
                'offered' => ['Accept or refuse, until '.$quote->valid_until->format('j M'), null],
                'accepted' => ['Send the shipping money', null],
                'paid' => [null, 'Paid'],
                'expired' => [null, 'This price has expired'],
                'declined' => [null, 'You refused this price'],
                default => [null, 'This price is no longer valid'],
            };
        }
        if ($row->kind === 'proof_rejected') {
            $waiting = $order && $order->order_status === 'pending_payment' && $order->payment_status !== 'paid'
                && $row->is(CustomerNotice::where('order_id', $order->id)->where('kind', 'proof_rejected')->latest('id')->first())
                && ! $order->proofs()->where('status', 'sent')->exists();

            return $waiting ? ['Send your receipt again', null] : [null, $order?->payment_status === 'paid' ? 'Your payment arrived' : null];
        }

        return [null, null];
    }

    /** Conversations where the shop wrote something that was not opened yet. */
    private static function conversations(User $user): Collection
    {
        return Conversations::withUnread(Conversation::where('user_id', $user->id), false)->with(['order', 'quoteRequest'])->orderByDesc('last_message_at')->limit(50)->get()
            ->filter(fn (Conversation $c) => $c->unread > 0)->values()
            ->map(fn (Conversation $c) => [
                'unread' => (int) $c->unread, 'about' => $c->order?->order_number ?? $c->quoteRequest?->number(), 'created_at' => $c->last_message_at,
                'target' => ['type' => 'messages', 'id' => $c->customerKey()],
            ]);
    }
}
