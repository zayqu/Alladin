<?php

namespace App\Mail;

use App\Models\Quote;
use App\Models\QuoteRequest;
use App\Support\Words;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

/** Tells the owner that somebody asks for a price, or the customer that the price is there. */
class QuoteMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(public QuoteRequest $asked, public ?Quote $quote = null) {}

    public function envelope(): Envelope
    {
        return new Envelope(subject: $this->quote
            ? ($this->quote->version > 1 ? Words::say('New price for {0}', $this->asked->what) : Words::say('Your price for {0}', $this->asked->what)).' ('.$this->asked->number().')'
            : 'Price request: '.number_format($this->asked->quantity).' '.$this->asked->unit.', '.$this->asked->what);
    }

    public function content(): Content
    {
        $base = rtrim((string) config($this->quote ? 'app.storefront_url' : 'app.admin_url'), '/');

        return new Content(view: 'emails.quote', with: ['url' => $base.($this->quote ? '/account/requests/' : '/sourcing/requests/').$this->asked->id]);
    }
}
