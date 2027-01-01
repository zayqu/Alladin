<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Collection;

/** "What does this cost?": something a customer wants, with a quantity and a place. */
class QuoteRequest extends Model
{
    protected $fillable = [
        'user_id', 'product_id', 'what', 'details', 'quantity', 'unit', 'target_price', 'target_currency', 'deliver_country', 'deliver_city',
        'needed_by', 'status', 'closed_reason', 'waiting_since', 'client_key',
    ];

    protected function casts(): array
    {
        return ['user_id' => 'integer', 'product_id' => 'integer', 'quantity' => 'integer', 'target_price' => 'float', 'needed_by' => 'date:Y-m-d', 'waiting_since' => 'datetime'];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }

    public function photos(): HasMany
    {
        return $this->hasMany(QuoteRequestPhoto::class);
    }

    public function quotes(): HasMany
    {
        return $this->hasMany(Quote::class)->orderBy('number')->orderByDesc('version');
    }

    public function number(): string
    {
        return 'SR-'.(1000 + $this->id);
    }

    /** The newest version of each quote, without those we took back. @return Collection<int, Quote> */
    public function current(): Collection
    {
        return $this->quotes->whereNotIn('status', ['replaced', 'withdrawn'])->values();
    }

    /**
     * The state of one price, knowing the others: when one is ordered, the prices sent before that are `passed`.
     * A price that we send after the order is meant as one more, and can be ordered too. Needs `quotes.order`.
     */
    public function stateOf(Quote $quote): string
    {
        $state = $quote->state();
        $other = $state === 'offered' && $this->quotes->contains(fn (Quote $q) => $q->id !== $quote->id && $q->state() === 'accepted' && $q->answered_at?->gte($quote->created_at));

        return $other ? 'passed' : $state;
    }

    /** closed, ordered, ready (a price waits for the customer), expired, or looking (we work on it) */
    public function state(): string
    {
        $states = $this->current()->map->state();

        return match (true) {
            $this->status === 'closed' => 'closed',
            $states->contains('accepted') => 'ordered',
            $this->status === 'waiting' => 'looking',
            $states->contains('offered') => 'ready',
            $states->contains('expired') => 'expired',
            default => 'looking',
        };
    }
}
