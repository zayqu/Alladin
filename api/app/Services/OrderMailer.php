<?php

namespace App\Services;

use App\Mail\HandoverMail;
use App\Mail\MessageMail;
use App\Mail\OrderConfirmationMail;
use App\Mail\OwnerOrderMail;
use App\Mail\PaymentProofMail;
use App\Mail\QuoteMail;
use App\Mail\ShippingQuoteMail;
use App\Models\HandoverFile;
use App\Models\Message;
use App\Models\Order;
use App\Models\OrderEmail;
use App\Models\PaymentProof;
use App\Models\Quote;
use App\Models\QuoteRequest;
use App\Models\ShippingQuote;
use App\Support\CheckoutGateways;
use App\Support\PanelRoles;
use Illuminate\Mail\Mailable;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;

/**
 * Every email about an order or a message. It is written down first, once per event, and sent after the customer has
 * the answer on screen, so a slow or broken mail service never delays or undoes an order or a payment.
 * What fails is tried again a few times on ordinary shop visits (the server runs no background jobs).
 */
class OrderMailer
{
    public const INVOICE = 'invoice';

    public const RECEIPT = 'receipt';

    /** To the administrators: a transfer to look for, or an online payment that arrived. */
    public const OWNER_NEW = 'owner_new';

    public const OWNER_PAID = 'owner_paid';

    public const SHIPPING_PRICE = 'shipping_price';

    public const HANDOVER = 'handover';

    public const SHIPPING_ANSWER = 'shipping_answer';

    public const OWNER_PROOF = 'owner_proof';

    public const PROOF_REJECTED = 'proof_rejected';

    /** A new message in a conversation, to the customer or to the administrators; `ref` is the message. */
    public const MESSAGE = 'message';

    public const OWNER_MESSAGE = 'owner_message';

    /** Somebody asks for a price (`ref` is the request), and the price is there (`ref` is the quote). */
    public const OWNER_REQUEST = 'owner_request';

    public const QUOTE = 'quote';

    /** Minutes to wait after each failed try; after the last one a person has to look. */
    private const WAIT = [5, 30, 120, 720];

    public static function queue(?int $orderId, string $kind, int $ref = 0): void
    {
        try {
            $email = OrderEmail::firstOrCreate(['order_id' => $orderId, 'kind' => $kind, 'ref' => $ref], ['next_try_at' => now()]);
            if ($email->wasRecentlyCreated) {
                defer(fn () => app(self::class)->attempt($email->id), always: true);
            }
        } catch (\Throwable $e) {
            Log::error('Order email could not be written down: '.$e->getMessage(), ['order_id' => $orderId, 'kind' => $kind]);
        }
    }

    /** Called on ordinary shop visits; looks at most once a minute. */
    public function retryIfDue(): void
    {
        if (! Cache::add('order-emails-checked', true, now()->addMinute())) {
            return;
        }
        // Stopped halfway through the last try: nobody knows whether it left.
        OrderEmail::where('status', 'sending')->where('attempts', '>', count(self::WAIT))->where('next_try_at', '<=', now())
            ->update(['status' => 'failed', 'next_try_at' => null]);
        OrderEmail::whereIn('status', ['waiting', 'sending'])->where('next_try_at', '<=', now())->orderBy('next_try_at')->limit(3)->pluck('id')
            ->each(fn (int $id) => $this->attempt($id));
    }

    /** The administrator asks for it: now, and also when it was sent before. */
    public function sendNow(Order $order, string $kind, int $ref = 0): OrderEmail
    {
        $email = OrderEmail::firstOrNew(['order_id' => $order->id, 'kind' => $kind, 'ref' => $ref]);
        $email->fill(['status' => 'waiting', 'attempts' => 0, 'last_error' => null, 'next_try_at' => now()])->save();
        $this->attempt($email->id);

        return $email->refresh();
    }

    public function attempt(int $id): void
    {
        // Only one visitor may take it; if this stops halfway it is free again after ten minutes.
        $taken = OrderEmail::whereKey($id)->whereIn('status', ['waiting', 'sending'])->where('next_try_at', '<=', now())
            ->update(['status' => 'sending', 'attempts' => DB::raw('attempts + 1'), 'next_try_at' => now()->addMinutes(10)]);
        $email = $taken ? OrderEmail::with('order')->find($id) : null;
        if (! $email || ($email->order_id && ! $email->order)) {
            return;
        }

        try {
            [$to, $mail] = $this->compose($email);
            if (! $mail || ! $to) {
                $email->update(['status' => $mail ? 'no_address' : 'skipped', 'next_try_at' => null]);

                return;
            }
            Mail::mailer(config('mail.default') === 'log' ? 'sendmail' : null)->to($to)->send($mail);
            $email->update(['status' => 'sent', 'sent_to' => mb_substr(implode(', ', (array) $to), 0, 500), 'sent_at' => now(), 'next_try_at' => null, 'last_error' => null]);
        } catch (\Throwable $e) {
            Log::error("Order email failed ({$email->kind}): ".$e->getMessage(), ['order_id' => $email->order_id]);
            $wait = self::WAIT[$email->attempts - 1] ?? null;
            $email->update(['status' => $wait ? 'waiting' : 'failed', 'next_try_at' => $wait ? now()->addMinutes($wait) : null, 'last_error' => mb_substr($e->getMessage(), 0, 300)]);
        }
    }

    /** @return array{0: string|list<string>|null, 1: ?Mailable} to whom and what; no mail when it is no longer true */
    private function compose(OrderEmail $email): array
    {
        if (in_array($email->kind, [self::MESSAGE, self::OWNER_MESSAGE], true)) {
            return $this->message(Message::with(['conversation.user', 'conversation.order', 'product'])->find($email->ref));
        }
        if ($email->kind === self::OWNER_REQUEST) {
            $asked = QuoteRequest::with('user')->whereHas('user')->find($email->ref);

            return [PanelRoles::administratorEmails(), $asked?->status === 'waiting' ? new QuoteMail($asked) : null];
        }
        if ($email->kind === self::QUOTE) {
            $quote = Quote::with('request.user')->find($email->ref);

            return [$quote?->request->user?->email, $quote?->status === 'offered' && $quote->request->user?->email_messages ? new QuoteMail($quote->request, $quote) : null];
        }
        $order = $email->order;
        // customer_email is normally the account's own email, but it may have been cleared before ordering.
        $customer = $order->customer_email ?: $order->guest_email ?: $order->user?->email;
        // Invoices and receipts always go out; news only to customers who want it.
        $wantsNews = $order->user?->email_order_news ?? true;
        $quote = str_starts_with($email->kind, 'shipping_') ? ShippingQuote::with('order')->find($email->ref) : null;
        $proof = in_array($email->kind, [self::OWNER_PROOF, self::PROOF_REJECTED], true) ? PaymentProof::with('order')->find($email->ref) : null;

        return match ($email->kind) {
            self::INVOICE => [$customer, $this->invoice($order)],
            self::RECEIPT => [$customer, $order->payment_status === 'paid' ? $this->confirmation($order) : null],
            self::OWNER_NEW => [PanelRoles::administratorEmails(), $order->order_status === 'pending_payment' ? new OwnerOrderMail($order) : null],
            self::OWNER_PAID => [PanelRoles::administratorEmails(), $order->payment_status === 'paid' ? new OwnerOrderMail($order) : null],
            self::SHIPPING_PRICE => [$customer, $wantsNews && $quote?->status === 'offered' ? new ShippingQuoteMail($quote) : null],
            self::HANDOVER => [$customer, $wantsNews && ($file = HandoverFile::find($email->ref)) ? new HandoverMail($order, $file->note) : null],
            self::SHIPPING_ANSWER => [PanelRoles::administratorEmails(), in_array($quote?->status, ['accepted', 'declined'], true) ? new ShippingQuoteMail($quote, true) : null],
            self::OWNER_PROOF => [PanelRoles::administratorEmails(), $proof?->status === 'sent' ? new PaymentProofMail($proof, true) : null],
            self::PROOF_REJECTED => [$customer, $wantsNews && $proof?->status === 'rejected' && $order->payment_status !== 'paid' ? new PaymentProofMail($proof) : null],
            default => [null, null],
        };
    }

    /** Only while it is unread, and never to an account that was closed. */
    private function message(?Message $message): array
    {
        $conversation = $message?->conversation;
        if (! $conversation?->user || ($message->from_staff && ! $conversation->user->email_messages) || $message->id <= $conversation->{$message->from_staff ? 'customer_read_id' : 'staff_read_id'}) {
            return [null, null];
        }

        return [$message->from_staff ? ($conversation->user->email ?: $conversation->order?->customer_email) : PanelRoles::administratorEmails(), new MessageMail($message)];
    }

    /** None once the pieces are no longer kept: the customer checks in the shop first. Without bank details it fails, so it is tried again and staff sees it. */
    private function invoice(Order $order): ?OrderConfirmationMail
    {
        if ($order->order_status !== 'pending_payment' || $order->payment_status === 'paid' || $order->reserved_until?->isPast() || ! CheckoutGateways::needsInstructions((string) $order->payment_method)) {
            return null;
        }
        $bankDetails = CheckoutGateways::instructions($order->payment_method);
        if (! filled($bankDetails)) {
            throw new \RuntimeException('Bank transfer is switched off or has no bank details, so this invoice was not sent.');
        }

        return $this->confirmation($order, $bankDetails);
    }

    private function confirmation(Order $order, ?string $bankDetails = null): OrderConfirmationMail
    {
        $currency = DB::table('currencies')->where('id', $order->currency_id)->first();

        return new OrderConfirmationMail($order, $currency?->code ?? 'TZS', $currency?->symbol ?: ($currency?->code ?? 'TZS'), $bankDetails);
    }
}
