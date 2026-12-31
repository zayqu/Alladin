<?php

namespace App\Mail;

use App\Models\PaymentProof;
use App\Support\Words;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Attachment;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Storage;

/** Tells the owner that a customer sent a receipt, or tells the customer that the money did not arrive. */
class PaymentProofMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(public PaymentProof $proof, public bool $forOwner = false) {}

    private function amount(): string
    {
        return 'TZS '.number_format(ceil((float) $this->proof->order->total_tzs));
    }

    public function envelope(): Envelope
    {
        $number = $this->proof->order->order_number;

        return new Envelope(subject: $this->forOwner
            ? 'Payment sent, please check: '.$this->amount().', '.$number
            : Words::say('We could not find your payment for order {0}', $number));
    }

    public function content(): Content
    {
        $order = $this->proof->order;

        return new Content(view: 'emails.payment-proof', with: [
            'order' => $order,
            'amount' => $this->amount(),
            'url' => rtrim((string) config($this->forOwner ? 'app.admin_url' : 'app.storefront_url'), '/').($this->forOwner ? '/orders/view/' : '/account/orders/').$order->id,
        ]);
    }

    /** @return array<int, Attachment> */
    public function attachments(): array
    {
        if (! $this->forOwner || ! $this->proof->file_path || ! Storage::disk('local')->exists($this->proof->file_path)) {
            return [];
        }

        return [Attachment::fromStorageDisk('local', $this->proof->file_path)
            ->as('receipt-'.$this->proof->order->order_number.'.'.pathinfo($this->proof->file_path, PATHINFO_EXTENSION))->withMime((string) $this->proof->mime)];
    }
}
