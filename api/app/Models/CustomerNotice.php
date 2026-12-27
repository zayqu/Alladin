<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** One line in a customer's notifications. What can be done about it is worked out when it is read. */
class CustomerNotice extends Model
{
    protected $fillable = ['user_id', 'kind', 'event', 'order_id', 'quote_request_id', 'ref', 'title', 'body'];

    protected function casts(): array
    {
        return ['user_id' => 'integer', 'order_id' => 'integer', 'quote_request_id' => 'integer', 'ref' => 'integer'];
    }

    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }

    public function quoteRequest(): BelongsTo
    {
        return $this->belongsTo(QuoteRequest::class);
    }
}
