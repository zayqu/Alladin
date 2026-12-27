<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Message extends Model
{
    protected $fillable = ['conversation_id', 'from_staff', 'sender_id', 'body', 'file_path', 'mime', 'product_id', 'client_key'];

    protected function casts(): array
    {
        return ['conversation_id' => 'integer', 'from_staff' => 'boolean', 'sender_id' => 'integer', 'product_id' => 'integer'];
    }

    public function conversation(): BelongsTo
    {
        return $this->belongsTo(Conversation::class);
    }

    public function sender(): BelongsTo
    {
        return $this->belongsTo(User::class, 'sender_id')->withTrashed();
    }

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }

    /** photo, pdf or nothing. */
    public function fileKind(): ?string
    {
        return $this->file_path ? ($this->mime === 'application/pdf' ? 'pdf' : 'photo') : null;
    }

    /** Whether there is a file, never where it lies. Customers see "Alladin", staff see which colleague wrote. */
    public function present(bool $forStaff): array
    {
        return $this->only(['id', 'body', 'from_staff', 'created_at']) + [
            'file' => $this->fileKind(),
            'mine' => $this->from_staff === $forStaff,
            'product' => $this->product?->only(['id', 'name', 'slug']),
        ] + ($forStaff ? ['sender' => $this->from_staff ? $this->sender?->name : null] : []);
    }
}
