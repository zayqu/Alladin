<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

/** One transfer as the bank shows it, in or out. Its lines say which orders it belongs to, never more than the whole. */
class BankTransfer extends Model
{
    protected $fillable = ['direction', 'amount_tzs', 'reference', 'reference_key', 'moved_on', 'recorded_by_user_id'];

    protected function casts(): array
    {
        return ['amount_tzs' => 'integer', 'moved_on' => 'date:Y-m-d'];
    }

    public function lines(): HasMany
    {
        return $this->hasMany(OrderReceipt::class);
    }
}
