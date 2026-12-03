<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class TaxRule extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'name',
        'region_label',
        'country_code',
        'rate_percent',
        'tax_class',
        'based_on',
        'priority',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'rate_percent' => 'decimal:4',
            'priority' => 'integer',
            'is_active' => 'boolean',
        ];
    }
}
