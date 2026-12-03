<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class OrderShipmentEvent extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'order_id',
        'shipping_location_id',
        'note',
        'created_by_user_id',
    ];

    protected function casts(): array
    {
        return [
            'order_id' => 'integer',
            'shipping_location_id' => 'integer',
            'created_by_user_id' => 'integer',
        ];
    }
}
