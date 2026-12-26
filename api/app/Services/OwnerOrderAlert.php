<?php

namespace App\Services;

use App\Mail\OwnerOrderMail;
use App\Models\Order;
use App\Support\PanelRoles;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;

class OwnerOrderAlert
{
    /** Emails every administrator. Best effort: a mail problem never stops an order. */
    public static function send(Order $order): void
    {
        try {
            if ($to = PanelRoles::administratorEmails()) {
                Mail::mailer(config('mail.default') === 'log' ? 'sendmail' : null)->to($to)->send(new OwnerOrderMail($order));
            }
        } catch (\Throwable $e) {
            Log::error('Owner order email failed: '.$e->getMessage(), ['order_id' => $order->id]);
        }
    }
}
