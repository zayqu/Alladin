<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class HandoverFile extends Model
{
    use SoftDeletes;

    protected $fillable = ['order_id', 'file_path', 'mime', 'note', 'added_by', 'removed_by'];

    public function order()
    {
        return $this->belongsTo(Order::class);
    }

    /** What customers and staff may see: never where the file lies. */
    public function present(): array
    {
        return $this->only(['id', 'note', 'created_at']) + ['file' => $this->mime === 'application/pdf' ? 'pdf' : 'photo'];
    }
}
