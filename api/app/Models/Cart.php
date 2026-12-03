<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Cart extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'user_id',
        'guest_token',
        'currency_id',
    ];

    protected function casts(): array
    {
        return [
            'user_id' => 'integer',
            'currency_id' => 'integer',
        ];
    }
}
