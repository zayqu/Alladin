<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Conversation extends Model
{
    protected $fillable = ['user_id', 'order_id', 'topic', 'needs_answer', 'customer_read_id', 'staff_read_id', 'last_message_at'];

    protected function casts(): array
    {
        return ['user_id' => 'integer', 'order_id' => 'integer', 'needs_answer' => 'boolean', 'customer_read_id' => 'integer', 'staff_read_id' => 'integer', 'last_message_at' => 'datetime'];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }

    public function messages(): HasMany
    {
        return $this->hasMany(Message::class);
    }

    public function lastMessage(): HasOne
    {
        return $this->hasOne(Message::class)->latestOfMany();
    }

    /** How the admin names it in an address: the order, or the customer. */
    public function staffKey(): string
    {
        return $this->order_id ? 'order-'.$this->order_id : 'customer-'.$this->user_id;
    }
}
