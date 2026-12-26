<?php

namespace App\Mail;

use App\Models\Order;
use App\Support\MoneyConverter;
use App\Support\SupportContact;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\DB;

/** Emailed to the customer: the invoice with bank details when they choose bank transfer, then the receipt once paid. */
class OrderConfirmationMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public Order $order,
        public string $currencyCode,
        public string $currencySymbol,
        public ?string $bankDetails = null
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(subject: $this->bankDetails
            ? 'Invoice for your Alladin order '.$this->order->order_number
            : 'Your Alladin order '.$this->order->order_number.' is confirmed');
    }

    public function content(): Content
    {
        // Converted at today's rate, which is accurate here since these emails go out
        // right when the order is placed or paid, not days later.
        $decimals = (int) (DB::table('currencies')->where('code', $this->currencyCode)->value('decimal_places') ?? ($this->currencyCode === 'TZS' ? 0 : 2));
        $format = function ($amountTzs) use ($decimals) {
            $value = MoneyConverter::fromTzs((float) $amountTzs, $this->currencyCode) ?? (float) $amountTzs;

            return trim($this->currencySymbol.' '.number_format($value, $decimals));
        };

        return new Content(
            view: 'emails.order-confirmation',
            with: [
                'order' => $this->order,
                'items' => $this->order->items()->get(),
                'format' => $format,
                'bankDetails' => $this->bankDetails,
                'support' => SupportContact::current(),
                'storefrontUrl' => rtrim((string) config('app.storefront_url'), '/'),
            ],
        );
    }
}
