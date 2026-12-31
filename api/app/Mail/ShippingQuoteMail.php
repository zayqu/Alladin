<?php

namespace App\Mail;

use App\Models\ShippingQuote;
use App\Support\Words;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

/** Tells the customer the shipping price of a packed order, or tells the owner what the customer answered. */
class ShippingQuoteMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(public ShippingQuote $quote, public bool $forOwner = false) {}

    private function amount(): string
    {
        return 'TZS '.number_format((float) $this->quote->amount_tzs);
    }

    public function envelope(): Envelope
    {
        $number = $this->quote->order->order_number;

        return new Envelope(subject: match (true) {
            ! $this->forOwner => Words::say('Shipping price for your Alladin order {0}', $number),
            $this->quote->status === 'accepted' => 'Shipping accepted, money to check: '.$this->amount().', '.$number,
            default => 'Shipping price refused: '.$number,
        });
    }

    public function content(): Content
    {
        $order = $this->quote->order;
        $base = rtrim((string) config($this->forOwner ? 'app.admin_url' : 'app.storefront_url'), '/');

        return new Content(view: 'emails.shipping-quote', with: [
            'order' => $order,
            'amount' => $this->amount(),
            'url' => $base.($this->forOwner ? '/orders/view/' : '/account/orders/').$order->id,
            'messagesUrl' => $base.'/account/messages/'.$order->id,
        ]);
    }
}
