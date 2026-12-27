<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** One price for a request. A changed price is a new version; the version before it is "replaced". */
class Quote extends Model
{
    protected $fillable = [
        'quote_request_id', 'number', 'version', 'product_id', 'title', 'description', 'quantity', 'unit_price', 'currency_code', 'unit_price_tzs',
        'production_days', 'note', 'photo_path', 'photo_mime', 'valid_until', 'status', 'changes_asked', 'order_id', 'created_by_user_id', 'answered_at',
    ];

    protected function casts(): array
    {
        return [
            'quote_request_id' => 'integer', 'number' => 'integer', 'version' => 'integer', 'product_id' => 'integer', 'quantity' => 'integer', 'unit_price' => 'float',
            'unit_price_tzs' => 'float', 'production_days' => 'integer', 'valid_until' => 'date:Y-m-d', 'changes_asked' => 'boolean', 'order_id' => 'integer', 'answered_at' => 'datetime',
        ];
    }

    public function request(): BelongsTo
    {
        return $this->belongsTo(QuoteRequest::class, 'quote_request_id');
    }

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }

    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }

    public function name(): string
    {
        return 'Q-'.$this->number;
    }

    public function totalTzs(): float
    {
        return $this->unit_price_tzs * $this->quantity;
    }

    /** An order that was cancelled frees its price again, until the date. */
    public function state(): string
    {
        $open = $this->status === 'offered' || ($this->status === 'accepted' && (! $this->order || $this->order->order_status === 'cancelled'));

        return $open ? ($this->valid_until->endOfDay()->isPast() ? 'expired' : 'offered') : $this->status;
    }
}
