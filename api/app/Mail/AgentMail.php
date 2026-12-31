<?php

namespace App\Mail;

use App\Models\ShippingAgentJob;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

/** News between Alladin and a shipping agent: price (please give one), collect (the goods are yours), waiting (a price for the owner). */
class AgentMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(public ShippingAgentJob $job, public string $about) {}

    public function envelope(): Envelope
    {
        $number = $this->job->order->order_number;

        return new Envelope(subject: match ($this->about) {
            'price' => "Alladin asks for a shipping price, {$number}",
            'collect' => "Please collect the goods, {$number}",
            default => $this->job->agent->name." gave a shipping price, {$number}",
        });
    }

    public function content(): Content
    {
        $base = rtrim((string) config('app.admin_url'), '/');

        return new Content(view: 'emails.agent', with: [
            'order' => $this->job->order,
            'url' => $base.($this->about === 'waiting' ? '/orders/view/'.$this->job->order_id : '/agent/jobs/'.$this->job->id),
        ]);
    }
}
