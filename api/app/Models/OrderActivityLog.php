<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class OrderActivityLog extends Model
{
    protected $fillable = [
        'order_id',
        'activity_type',
        'old_value',
        'new_value',
        'shipping_location_id',
        'note',
        'changed_by_user_id',
        'show_to_customer',
    ];

    protected function casts(): array
    {
        return [
            'order_id' => 'integer',
            'shipping_location_id' => 'integer',
            'changed_by_user_id' => 'integer',
            'show_to_customer' => 'boolean',
        ];
    }
}
