<?php

namespace App\Mail;

use App\Models\Order;
use App\Models\StoreSetting;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\DB;

/** Asks every customer the same, happy or not, and promises nothing for it: that is what Google and the app stores want. */
class ReviewMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(public Order $order) {}

    public function envelope(): Envelope
    {
        return new Envelope(subject: 'How was your Alladin order '.$this->order->order_number.'?');
    }

    public function content(): Content
    {
        $base = rtrim((string) config('app.storefront_url'), '/');

        return new Content(view: 'emails.review', with: [
            'products' => DB::table('order_items as oi')->join('products as p', 'p.id', '=', 'oi.product_id')->where('oi.order_id', $this->order->id)
                ->whereNull('p.deleted_at')->where('p.status', 'active')->distinct()->limit(5)->get(['p.name', 'p.slug'])
                ->map(fn ($p) => [$p->name, "{$base}/products/{$p->slug}?review=1"]),
            'url' => $base.'/account/orders/'.$this->order->id,
            'google' => StoreSetting::current()->google_review_url,
        ]);
    }
}
