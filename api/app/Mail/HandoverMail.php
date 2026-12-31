<?php

namespace App\Mail;

use App\Models\Order;
use App\Support\ShippingChoice;
use App\Support\Words;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

/** Photos or papers of the handover are in the order. They stay there: this email holds only the way to them. */
class HandoverMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(public Order $order, public ?string $note = null) {}

    public function envelope(): Envelope
    {
        return new Envelope(subject: Words::say('Photos and papers of your Alladin order {0}', $this->order->order_number));
    }

    public function content(): Content
    {
        $base = rtrim((string) config('app.storefront_url'), '/');

        return new Content(view: 'emails.handover', with: [
            'agent' => $this->order->shipping_by === ShippingChoice::OWN_AGENT ? $this->order->agent_name : null,
            'url' => $base.'/account/orders/'.$this->order->id,
            'messagesUrl' => $base.'/account/messages/'.$this->order->id,
        ]);
    }
}
