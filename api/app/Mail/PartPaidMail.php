<?php

namespace App\Mail;

use App\Models\Order;
use App\Support\Words;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

/** Tells the customer how much of a bank transfer arrived and how much is still missing. */
class PartPaidMail extends Mailable
{
    use Queueable, SerializesModels;

    /** @param  array{received_tzs: int, missing_tzs: int}  $part */
    public function __construct(public Order $order, public array $part) {}

    public function envelope(): Envelope
    {
        return new Envelope(subject: Words::say('A part of your money arrived for order {0}', $this->order->order_number));
    }

    public function content(): Content
    {
        return new Content(view: 'emails.part-paid', with: [
            'received' => 'TZS '.number_format($this->part['received_tzs']),
            'missing' => 'TZS '.number_format($this->part['missing_tzs']),
            'url' => rtrim((string) config('app.storefront_url'), '/').'/account/orders/'.$this->order->id,
        ]);
    }
}
