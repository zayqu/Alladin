<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class PurchaseOrder extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'reference', 'supplier_id', 'warehouse_id', 'currency_id', 'status',
        'subtotal_tzs', 'tax_tzs', 'total_tzs',
        'ordered_at', 'expected_date', 'received_at', 'notes',
    ];

    protected function casts(): array
    {
        return [
            'supplier_id' => 'integer',
            'warehouse_id' => 'integer',
            'currency_id' => 'integer',
            'subtotal_tzs' => 'decimal:2',
            'tax_tzs' => 'decimal:2',
            'total_tzs' => 'decimal:2',
            'ordered_at' => 'datetime',
            'expected_date' => 'date',
            'received_at' => 'datetime',
        ];
    }

    public function supplier(): BelongsTo
    {
        return $this->belongsTo(Supplier::class);
    }

    public function warehouse(): BelongsTo
    {
        return $this->belongsTo(Warehouse::class);
    }

    public function items(): HasMany
    {
        return $this->hasMany(PurchaseOrderItem::class);
    }
}
