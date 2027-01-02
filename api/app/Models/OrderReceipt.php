<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/** One line of money for an order: in (more than zero) or back (less than zero). Never changed, only taken back with who and when. */
class OrderReceipt extends Model
{
    protected $fillable = ['order_id', 'purpose', 'shipping_quote_id', 'bank_transfer_id', 'amount_tzs', 'reference', 'moved_on', 'note', 'recorded_by_user_id', 'voided_at', 'voided_by_user_id'];

    protected function casts(): array
    {
        return ['order_id' => 'integer', 'amount_tzs' => 'integer', 'moved_on' => 'date:Y-m-d', 'voided_at' => 'datetime'];
    }

    public function order()
    {
        return $this->belongsTo(Order::class)->withTrashed();
    }
}
