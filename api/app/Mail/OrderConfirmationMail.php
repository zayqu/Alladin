<?php

namespace App\Mail;

use App\Models\Order;
use App\Support\CheckoutGateways;
use App\Support\MoneyConverter;
use App\Support\Words;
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
    ) {
        // Without bank details this mail says that the money arrived.
        if (! filled($bankDetails) && $order->payment_status !== 'paid') {
            throw new \LogicException('Order '.$order->order_number.' is not paid, so it gets no receipt.');
        }
    }

    public function envelope(): Envelope
    {
        return new Envelope(subject: $this->bankDetails
            ? Words::say('Invoice for your Alladin order {0}', $this->order->order_number)
            : ($this->order->stock_short ? Words::say('We received your payment for Alladin order {0}', $this->order->order_number) : Words::say('Your Alladin order {0} is confirmed', $this->order->order_number)));
    }

    public function content(): Content
    {
        // A transfer is paid in shillings, so its invoice and receipt give the exact shillings, never a converted amount.
        // Others are converted at today's rate; without a rate they stay in shillings.
        $converted = $this->bankDetails === null && ! CheckoutGateways::needsInstructions((string) $this->order->payment_method)
            && MoneyConverter::fromTzs(1.0, $this->currencyCode) !== null;
        $decimals = (int) (DB::table('currencies')->where('code', $this->currencyCode)->value('decimal_places') ?? ($this->currencyCode === 'TZS' ? 0 : 2));
        $format = function ($amountTzs) use ($decimals, $converted) {
            if (! $converted) {
                return 'TZS '.number_format(ceil((float) $amountTzs));
            }
            $value = MoneyConverter::fromTzs((float) $amountTzs, $this->currencyCode);

            return trim($this->currencySymbol.' '.number_format($value, $decimals));
        };

        return new Content(
            view: 'emails.order-confirmation',
            with: [
                'order' => $this->order,
                'items' => $this->order->items()->get(),
                'format' => $format,
                'bankDetails' => $this->bankDetails,
                'storefrontUrl' => rtrim((string) config('app.storefront_url'), '/'),
            ],
        );
    }
}
