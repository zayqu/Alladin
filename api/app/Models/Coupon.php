<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Coupon extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'code',
        'type',
        'value',
        'minimum_order_tzs',
        'maximum_discount_tzs',
        'usage_limit',
        'usage_count',
        'is_active',
        'expires_at',
    ];

    protected $casts = [
        'value' => 'decimal:2',
        'minimum_order_tzs' => 'decimal:2',
        'maximum_discount_tzs' => 'decimal:2',
        'usage_count' => 'integer',
        'usage_limit' => 'integer',
        'is_active' => 'boolean',
        'expires_at' => 'datetime',
    ];
}
