<?php

namespace App\Mail;

use App\Models\Message;
use App\Models\StoreSetting;
use App\Support\Words;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

/** Tells one side that the other wrote. The answer is given in the shop or the admin, not by email. */
class MessageMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(public Message $chat) {}

    public function envelope(): Envelope
    {
        $order = $this->chat->conversation->order;
        $asked = $this->chat->conversation->quoteRequest;

        if ($this->chat->from_staff) {
            $shop = StoreSetting::current()->store_name;

            return new Envelope(subject: match (true) {
                (bool) $order => Words::say('New message from {0} about order {1}', $shop, $order->order_number),
                (bool) $asked => Words::say('New message from {0} about price request {1}', $shop, $asked->number()),
                default => Words::say('New message from {0}', $shop),
            });
        }

        return new Envelope(subject: 'Message from '.$this->chat->conversation->user->name
            .($order ? ' about order '.$order->order_number : ($asked ? ' about price request '.$asked->number() : '')));
    }

    public function content(): Content
    {
        $conversation = $this->chat->conversation;

        return new Content(view: 'emails.message', with: [
            'conversation' => $conversation,
            'forOwner' => ! $this->chat->from_staff,
            'url' => $this->chat->from_staff
                ? rtrim((string) config('app.storefront_url'), '/').'/account/messages/'.$conversation->customerKey()
                : rtrim((string) config('app.admin_url'), '/').'/customers/messages/'.$conversation->staffKey(),
        ]);
    }
}
