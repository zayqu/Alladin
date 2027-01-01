<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Order extends Model
{
    use SoftDeletes;

    /** The most one order can cost, in whole shillings. Well below what the database can keep. */
    public const MOST_TZS = 999_999_999_999;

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
        'shipping_speed',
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

    /** The days the money came and went back are written once, so a later change of the order never moves them to another month. */
    protected static function booted(): void
    {
        static::saving(function (Order $order) {
            if (! $order->isDirty('payment_status')) {
                return;
            }
            match ($order->payment_status) {
                'paid' => [$order->paid_at ??= now(), $order->refunded_at = null],
                'refunded' => $order->refunded_at ??= now(),
                default => [$order->paid_at = null, $order->refunded_at = null],
            };
        });
    }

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
            'goods_checked_at' => 'datetime',
            'paid_at' => 'datetime',
            'refunded_at' => 'datetime',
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

    /** Made or bought for this customer after a price request: the goods do not lie in the stock, so a person says when they are here. */
    public function waitsForGoods(): bool
    {
        return ! $this->goods_checked_at && ! $this->dispatched_at && $this->items()->whereNotNull('quote_id')->exists();
    }

    /** The customer can still pay or cancel it. */
    public function waitsForPayment(): bool
    {
        return in_array($this->payment_status, ['pending', 'unpaid', 'failed'], true) && $this->order_status === 'pending_payment';
    }
}
