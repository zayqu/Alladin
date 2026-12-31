<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/** One order that one shipping agent was asked about: asked → offered → chosen, or refused, or closed. */
class ShippingAgentJob extends Model
{
    protected $guarded = ['id'];

    protected function casts(): array
    {
        return ['order_id' => 'integer', 'shipping_agent_id' => 'integer', 'cartons' => 'integer', 'weight_kg' => 'float', 'volume_m3' => 'float', 'amount' => 'float', 'amount_tzs' => 'float',
            'valid_until' => 'date:Y-m-d', 'answered_at' => 'datetime', 'received_at' => 'datetime'];
    }

    public function order()
    {
        return $this->belongsTo(Order::class);
    }

    public function agent()
    {
        return $this->belongsTo(ShippingAgent::class, 'shipping_agent_id')->withTrashed();
    }

    public function expired(): bool
    {
        return $this->status === 'offered' && $this->valid_until?->endOfDay()->isPast();
    }

    /** What the agent has to do or wait for: price, waiting, expired, refused, closed, chosen, collect, way, done, cancelled. */
    public function step(): string
    {
        $order = $this->order;
        $over = in_array($order->order_status, ['cancelled', 'refunded'], true) || $order->payment_status === 'refunded';

        return match (true) {
            $over => 'cancelled',
            $this->status === 'asked' => 'price',
            $this->expired() => 'expired',
            $this->status !== 'chosen' => ['offered' => 'waiting', 'refused' => 'refused'][$this->status] ?? 'closed',
            $order->order_status === 'delivered' => 'done',
            $this->received_at !== null => 'way',
            ShippingQuote::where('order_id', $order->id)->where('status', 'paid')->exists() => 'collect',
            default => 'chosen',
        };
    }
}
