<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class CustomerGroup extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'name',
        'slug',
        'description',
        'default_discount_percent',
        'minimum_order_tzs',
        'tax_exempt',
        'free_shipping',
        'sort_order',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'default_discount_percent' => 'decimal:2',
            'minimum_order_tzs' => 'decimal:2',
            'tax_exempt' => 'boolean',
            'free_shipping' => 'boolean',
            'sort_order' => 'integer',
            'is_active' => 'boolean',
        ];
    }

    public function users(): HasMany
    {
        return $this->hasMany(User::class, 'customer_group_id');
    }
}
