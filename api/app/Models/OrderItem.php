<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class OrderItem extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'order_id',
        'product_id',
        'quote_id',
        'product_name',
        'color',
        'sku',
        'quantity',
        'unit_price_tzs',
        'line_total_tzs',
        'stock_taken',
    ];

    protected function casts(): array
    {
        return [
            'order_id' => 'integer',
            'product_id' => 'integer',
            'quantity' => 'integer',
            'unit_price_tzs' => 'decimal:2',
            'line_total_tzs' => 'decimal:2',
            'stock_taken' => 'integer',
        ];
    }
}
