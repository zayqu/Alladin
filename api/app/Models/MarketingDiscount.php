<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

class MarketingDiscount extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'name', 'slug', 'type', 'value', 'minimum_order_tzs', 'maximum_discount_tzs',
        'applies_to', 'category_id', 'product_id', 'is_active',
        'starts_at', 'ends_at', 'priority',
    ];

    protected function casts(): array
    {
        return [
            'value' => 'decimal:4',
            'minimum_order_tzs' => 'decimal:2',
            'maximum_discount_tzs' => 'decimal:2',
            'category_id' => 'integer',
            'product_id' => 'integer',
            'is_active' => 'boolean',
            'starts_at' => 'datetime',
            'ends_at' => 'datetime',
            'priority' => 'integer',
        ];
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }
}
