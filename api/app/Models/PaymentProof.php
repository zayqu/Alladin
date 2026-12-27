<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PaymentProof extends Model
{
    protected $fillable = ['order_id', 'message', 'file_path', 'mime', 'status', 'answer', 'answered_by', 'answered_at'];

    protected function casts(): array
    {
        return ['order_id' => 'integer', 'answered_by' => 'integer', 'answered_at' => 'datetime'];
    }

    public function order()
    {
        return $this->belongsTo(Order::class);
    }

    /** What customers and staff may see: whether there is a file, never where it lies. */
    public function present(): array
    {
        return $this->only(['id', 'message', 'status', 'answer', 'created_at', 'answered_at']) + ['file' => match (true) {
            ! $this->file_path => null,
            $this->mime === 'application/pdf' => 'pdf',
            default => 'photo',
        }];
    }
}
