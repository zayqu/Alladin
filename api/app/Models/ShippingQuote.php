<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/** One shipping price offered for an order. */
class ShippingQuote extends Model
{
    protected $table = 'order_shipping_quotes';

    protected $fillable = ['order_id', 'amount_tzs', 'note', 'valid_until', 'status', 'created_by_user_id', 'answered_at', 'paid_at', 'reference', 'received_tzs', 'bank_reference', 'paid_by_user_id', 'refund', 'refund_note'];

    protected function casts(): array
    {
        return ['order_id' => 'integer', 'amount_tzs' => 'decimal:2', 'valid_until' => 'date:Y-m-d', 'answered_at' => 'datetime', 'paid_at' => 'datetime'];
    }

    public function order()
    {
        return $this->belongsTo(Order::class);
    }

    /** An offer nobody answered in time is expired; that is not stored. */
    public function state(): string
    {
        return $this->status === 'offered' && $this->valid_until->endOfDay()->isPast() ? 'expired' : $this->status;
    }
}
