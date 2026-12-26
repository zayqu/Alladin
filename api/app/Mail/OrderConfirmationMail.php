<?php

namespace App\Mail;

use App\Models\Order;
use App\Support\MoneyConverter;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

/** The receipt emailed to a customer the moment their order is marked paid, whichever gateway did it. */
class OrderConfirmationMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public Order $order,
        public string $currencyCode,
        public string $currencySymbol
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(subject: 'Your Alladin order '.$this->order->order_number.' is confirmed');
    }

    public function content(): Content
    {
        // Converted at today's rate, which is accurate here since this email goes out
        // right when the order is paid, not days later.
        $format = function ($amountTzs) {
            $value = MoneyConverter::fromTzs((float) $amountTzs, $this->currencyCode) ?? (float) $amountTzs;

            return trim($this->currencySymbol.' '.number_format($value, 2));
        };

        return new Content(
            view: 'emails.order-confirmation',
            with: [
                'order' => $this->order,
                'items' => $this->order->items()->get(),
                'format' => $format,
                'storefrontUrl' => rtrim((string) config('app.storefront_url'), '/'),
            ],
        );
    }
}
