<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/** One email about an order: waiting → sending → sent, or failed after the last try, or skipped when no longer true. */
class OrderEmail extends Model
{
    protected $fillable = ['order_id', 'kind', 'ref', 'sent_to', 'status', 'attempts', 'last_error', 'next_try_at', 'sent_at'];

    protected function casts(): array
    {
        return ['order_id' => 'integer', 'ref' => 'integer', 'attempts' => 'integer', 'next_try_at' => 'datetime', 'sent_at' => 'datetime'];
    }

    public function order()
    {
        return $this->belongsTo(Order::class);
    }
}
