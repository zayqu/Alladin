<?php

namespace App\Mail;

use App\Models\Message;
use App\Models\StoreSetting;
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

        return new Envelope(subject: ($this->chat->from_staff ? 'New message from '.StoreSetting::current()->store_name : 'Message from '.$this->chat->conversation->user->name)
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
