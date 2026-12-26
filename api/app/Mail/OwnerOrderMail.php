<?php

namespace App\Mail;

use App\Models\Order;
use App\Support\CheckoutGateways;
use App\Support\MoneyConverter;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Address;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\DB;

/** Tells the owner about an order: money to look for in the bank, or an online payment that arrived. */
class OwnerOrderMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(public Order $order) {}

    private function total(): string
    {
        $currency = DB::table('currencies')->where('id', $this->order->currency_id)->first();
        $tzs = 'TZS '.number_format((float) $this->order->total_tzs);
        $code = $currency?->code ?? 'TZS';
        $value = $code === 'TZS' ? null : MoneyConverter::fromTzs((float) $this->order->total_tzs, $code);

        return $value === null ? $tzs : $code.' '.number_format($value, 2).' ('.$tzs.')';
    }

    private function isTransfer(): bool
    {
        return $this->order->payment_status !== 'paid' && CheckoutGateways::needsInstructions((string) $this->order->payment_method);
    }

    public function envelope(): Envelope
    {
        $email = $this->order->customer_email ?: $this->order->guest_email;

        return new Envelope(
            replyTo: $email ? [new Address($email, (string) $this->order->customer_name)] : [],
            subject: ($this->isTransfer() ? 'Bank transfer to check: ' : 'Paid order: ').$this->total().', '.$this->order->order_number,
        );
    }

    public function content(): Content
    {
        return new Content(view: 'emails.owner-order', with: [
            'order' => $this->order,
            'items' => $this->order->items()->get(),
            'total' => $this->total(),
            'transfer' => $this->isTransfer(),
            'adminUrl' => rtrim((string) config('app.admin_url'), '/'),
        ]);
    }
}
