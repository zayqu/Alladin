<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

class Campaign extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'name', 'slug', 'description', 'status',
        'marketing_discount_id', 'coupon_id',
        'starts_at', 'ends_at',
    ];

    protected function casts(): array
    {
        return [
            'marketing_discount_id' => 'integer',
            'coupon_id' => 'integer',
            'starts_at' => 'datetime',
            'ends_at' => 'datetime',
        ];
    }

    public function marketingDiscount(): BelongsTo
    {
        return $this->belongsTo(MarketingDiscount::class);
    }

    public function coupon(): BelongsTo
    {
        return $this->belongsTo(Coupon::class);
    }
}
