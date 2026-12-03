<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Payment extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'order_id',
        'provider',
        'amount_tzs',
        'status',
        'external_reference',
        'raw_payload',
    ];

    protected function casts(): array
    {
        return [
            'order_id' => 'integer',
            'amount_tzs' => 'decimal:2',
            'raw_payload' => 'array',
        ];
    }

    public function order()
    {
        return $this->belongsTo(Order::class);
    }
}
