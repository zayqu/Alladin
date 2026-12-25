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

    /** Keep the provider's failure reason so admins can see it on the transaction page. */
    public function recordError(string $provider, string $message): void
    {
        $this->raw_payload = array_merge($this->raw_payload ?? [], [
            'last_error' => ['provider' => $provider, 'message' => $message, 'at' => now()->toIso8601String()],
        ]);
        $this->save();
    }

    public function order()
    {
        return $this->belongsTo(Order::class);
    }
}
