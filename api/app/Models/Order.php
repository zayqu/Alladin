<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Order extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'order_number',
        'checkout_key',
        'user_id',
        'guest_email',
        'guest_phone',
        'customer_name',
        'customer_phone',
        'customer_email',
        'shipping_address_line1',
        'shipping_city',
        'shipping_region',
        'shipping_country',
        'shipping_notes',
        'shipping_by',
        'agent_name',
        'agent_phone',
        'agent_mark',
        'payment_method',
        'payment_status',
        'order_status',
        'currency_id',
        'current_shipping_location_id',
        'coupon_id',
        'coupon_code',
        'subtotal_tzs',
        'shipping_fee_tzs',
        'discount_tzs',
        'total_tzs',
        'reserved_until',
        'stock_short',
        'dispatched_at',
    ];

    protected $hidden = ['checkout_key'];

    protected function casts(): array
    {
        return [
            'user_id' => 'integer',
            'currency_id' => 'integer',
            'current_shipping_location_id' => 'integer',
            'coupon_id' => 'integer',
            'subtotal_tzs' => 'decimal:2',
            'shipping_fee_tzs' => 'decimal:2',
            'discount_tzs' => 'decimal:2',
            'total_tzs' => 'decimal:2',
            'reserved_until' => 'datetime',
            'stock_short' => 'boolean',
            'dispatched_at' => 'datetime',
        ];
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function items()
    {
        return $this->hasMany(OrderItem::class);
    }

    public function proofs()
    {
        return $this->hasMany(PaymentProof::class);
    }

    public function payments()
    {
        return $this->hasMany(Payment::class);
    }
}
