<?php

namespace App\Services;

use App\Models\Order;
use App\Models\Quote;
use App\Models\QuoteRequest;
use App\Models\User;
use App\Support\MoneyConverter;
use App\Support\ProductPhotos;
use App\Support\SafeUpload;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

/**
 * A request for a price from beginning to end. Prices are fixed in shillings when they are sent. A quote is no order:
 * it is accepted by placing the order at checkout, where the version and its date are checked again under a lock.
 */
class QuoteRequests
{
    private const A_DAY = 10;

    /** @param  list<UploadedFile>  $photos */
    public function ask(User $user, array $data, array $photos): QuoteRequest
    {
        if ($sent = QuoteRequest::where('user_id', $user->id)->where('client_key', $data['client_key'])->first()) {
            return $sent;
        }
        if (QuoteRequest::where('user_id', $user->id)->where('created_at', '>', now()->subDay())->count() >= self::A_DAY) {
            $this->refuse('You sent many requests today. Please send the next one tomorrow, or write to us in your messages.');
        }

        $paths = [];
        try {
            $asked = DB::transaction(function () use ($user, $data, $photos, &$paths) {
                $asked = QuoteRequest::create($data + ['user_id' => $user->id, 'status' => 'waiting', 'waiting_since' => now()]);
                foreach ($photos as $photo) {
                    [$path, $mime] = SafeUpload::store($photo, 'quote-requests/'.$asked->id, 'photos');
                    $paths[] = $path;
                    $asked->photos()->create(['path' => $path, 'mime' => $mime]);
                }

                return $asked;
            });
        } catch (UniqueConstraintViolationException) {
            Storage::disk('local')->delete($paths);

            return QuoteRequest::where('user_id', $user->id)->where('client_key', $data['client_key'])->firstOrFail();
        }
        OrderMailer::queue(null, OrderMailer::OWNER_REQUEST, $asked->id);

        return $asked;
    }

    /** A new price, or with `quote` a new version of one. */
    public function offer(int $requestId, array $data, ?UploadedFile $photo, ?int $staffId): Quote
    {
        $tzs = MoneyConverter::toTzs((float) $data['unit_price'], $data['currency_code']);
        if (! $tzs || round($tzs) < 1) {
            $this->refuse('This price cannot be changed into shillings. Check the currency and its rate.', 'unit_price');
        }
        if (round($tzs) * (int) $data['quantity'] > Order::MOST_TZS) {
            $this->refuse('This total is higher than one order can be (TZS '.number_format(Order::MOST_TZS).'). Check the price and the quantity.', 'unit_price');
        }
        [$path, $mime] = SafeUpload::store($photo, 'quotes/'.$requestId, 'photo');

        try {
            $quote = DB::transaction(function () use ($requestId, $data, $path, $mime, $staffId, $tzs) {
                $asked = QuoteRequest::lockForUpdate()->findOrFail($requestId);
                $before = isset($data['quote_id']) ? Quote::where('quote_request_id', $asked->id)->with('order')->findOrFail($data['quote_id']) : null;
                if ($asked->status === 'closed') {
                    $this->refuse('This request is closed.');
                }
                if ($before && (in_array($before->status, ['replaced', 'withdrawn'], true) || $before->state() === 'accepted')) {
                    $this->refuse('This price can no longer be changed. Send a new one.');
                }
                $before?->update(['status' => 'replaced']);
                $quote = Quote::create([
                    'quote_request_id' => $asked->id,
                    'number' => $before->number ?? max(1000, (int) Quote::lockForUpdate()->max('number')) + 1,
                    'version' => ($before->version ?? 0) + 1,
                    'product_id' => $data['product_id'] ?? null, 'title' => $data['title'], 'description' => $data['description'] ?? null, 'quantity' => $data['quantity'],
                    'unit_price' => $data['unit_price'], 'currency_code' => strtoupper($data['currency_code']), 'unit_price_tzs' => round($tzs),
                    'production_days' => $data['production_days'] ?? null, 'note' => $data['note'] ?? null,
                    'photo_path' => $path ?? $before?->photo_path, 'photo_mime' => $mime ?? $before?->photo_mime,
                    'valid_until' => now()->addDays((int) $data['days'])->toDateString(), 'status' => 'offered', 'created_by_user_id' => $staffId,
                ]);
                $asked->update(['status' => 'quoted', 'waiting_since' => null]);

                return $quote;
            });
        } catch (\Throwable $e) {
            $path && Storage::disk('local')->delete($path);
            throw $e;
        }
        OrderMailer::queue(null, OrderMailer::QUOTE, $quote->id);
        CustomerNotices::quote($quote);

        return $quote;
    }

    public function withdraw(int $requestId, int $quoteId): void
    {
        DB::transaction(function () use ($requestId, $quoteId) {
            $asked = QuoteRequest::lockForUpdate()->findOrFail($requestId);
            $quote = Quote::where('quote_request_id', $asked->id)->with('order')->findOrFail($quoteId);
            if (! in_array($quote->state(), ['offered', 'expired'], true)) {
                $this->refuse('Only a price that nobody accepted can be taken back.');
            }
            $quote->update(['status' => 'withdrawn']);
            $this->waitAgain($asked);
        });
    }

    /** "decline", "changes" or "update" (a new price after the date). What the customer says also stands in the messages. */
    public function answer(QuoteRequest $asked, int $quoteId, string $answer, array $parts, ?string $details): void
    {
        $quote = DB::transaction(function () use ($asked, $quoteId, $answer) {
            $asked = QuoteRequest::lockForUpdate()->findOrFail($asked->id);
            $quote = Quote::where('quote_request_id', $asked->id)->with('order')->findOrFail($quoteId);
            if ($asked->status === 'closed' || $quote->state() !== ($answer === 'update' ? 'expired' : 'offered')) {
                $this->refuse($quote->status === 'replaced' ? 'There is a newer version of this price. Look at that one first.' : 'This price has changed. Open the request again.');
            }
            if ($answer === 'decline') {
                $quote->update(['status' => 'declined', 'answered_at' => now()]);
                $this->waitAgain($asked);
            } else {
                $quote->update(['changes_asked' => true]);
                $asked->update(['status' => 'waiting', 'waiting_since' => now()]);
            }

            return $quote;
        });

        $name = $quote->name().($quote->version > 1 ? ', version '.$quote->version : '');
        $line = match ($answer) {
            'decline' => 'I do not take price '.$name.'.',
            'update' => 'Price '.$name.' has expired. Please send me a new one.',
            default => 'Please change price '.$name.($parts ? ': '.mb_strtolower(implode(', ', $parts)) : '').'.',
        };
        Conversations::note(Conversations::aboutRequest($asked), trim($line."\n".$details), $asked->user_id, "quote-{$quote->id}-{$answer}-".Str::random(8));
    }

    public function close(int $requestId, ?string $reason, bool $byStaff = false): void
    {
        $asked = DB::transaction(function () use ($requestId, $reason) {
            $asked = QuoteRequest::lockForUpdate()->findOrFail($requestId);
            if ($asked->load('quotes.order')->state() === 'ordered') {
                $this->refuse('This request became an order, so it cannot be closed.');
            }
            $asked->update(['status' => 'closed', 'closed_reason' => $reason, 'waiting_since' => null]);

            return $asked;
        });
        if ($byStaff) {
            CustomerNotices::requestClosed($asked);
        }
    }

    /** The line that checkout sells: exactly the quote, whatever the shop's price is today. */
    public function line(int $quoteId, ?int $userId): object
    {
        $quote = Quote::whereHas('request', fn ($q) => $q->where('user_id', $userId ?? 0))->with(['request.quotes.order', 'order'])->find($quoteId);
        if (! $quote) {
            $this->refuse('This price is no longer valid. Open your request to see what changed.');
        }
        $this->mustBeOpen($quote->request, $quote);

        return (object) [
            'id' => null, 'quote_id' => $quote->id, 'product_id' => null, 'product_name' => $quote->title, 'plain_name' => $quote->title, 'color' => '',
            'quantity' => $quote->quantity, 'price_tzs' => $quote->unit_price_tzs,
        ];
    }

    /** Call inside the transaction that makes the order. */
    public function accept(int $quoteId, Order $order): void
    {
        $asked = QuoteRequest::lockForUpdate()->findOrFail(Quote::whereKey($quoteId)->value('quote_request_id'));
        if ($asked->user_id !== $order->user_id) {
            $this->refuse('This price is no longer valid. Open your request to see what changed.');
        }
        // The other prices as they are now: the request is locked, so nobody can order one of them meanwhile.
        // The orders with a lock too: a plain read would not show an order of the same second.
        $quotes = Quote::where('quote_request_id', $asked->id)->with(['order' => fn ($q) => $q->lockForUpdate()])->lockForUpdate()->get();
        $asked->setRelation('quotes', $quotes);
        $quote = $quotes->firstWhere('id', $quoteId);
        $this->mustBeOpen($asked, $quote);
        $quote->update(['status' => 'accepted', 'order_id' => $order->id, 'answered_at' => now()]);
        $asked->update(['status' => 'ordered', 'waiting_since' => null]);
    }

    private function mustBeOpen(QuoteRequest $asked, Quote $quote): void
    {
        $state = $asked->status === 'closed' ? 'closed' : $asked->stateOf($quote);
        if ($state === 'passed') {
            $this->refuse('You already ordered another price of this request. Write to us if you need both.');
        }
        if ($state !== 'offered') {
            $this->refuse('This price is no longer valid. Open your request to see what changed.');
        }
    }

    /** Requests for a list, newest first for the customer. */
    public static function row(QuoteRequest $asked): array
    {
        $current = $asked->current();
        $open = $current->filter(fn (Quote $q) => $asked->stateOf($q) === 'offered');

        return [
            'id' => $asked->id, 'number' => $asked->number(), 'what' => $asked->what, 'quantity' => $asked->quantity, 'unit' => $asked->unit,
            'deliver_city' => $asked->deliver_city, 'deliver_country' => $asked->deliver_country, 'state' => $asked->state(),
            'quotes_ready' => $open->count(), 'first_expires' => $open->min(fn (Quote $q) => $q->valid_until->toDateString()),
            'closed_reason' => $asked->closed_reason, 'photo_id' => $asked->photos->first()?->id, 'created_at' => $asked->created_at, 'waiting_since' => $asked->waiting_since,
        ];
    }

    public static function whole(QuoteRequest $asked): array
    {
        $asked->load(['photos', 'quotes.order', 'quotes.product', 'product']);
        $photos = ProductPhotos::main($asked->quotes->pluck('product_id')->push($asked->product_id)->filter());
        $versions = $asked->quotes->groupBy('number');

        return self::row($asked) + [
            'details' => $asked->details, 'target_price' => $asked->target_price, 'target_currency' => $asked->target_currency,
            'needed_by' => $asked->needed_by?->toDateString(), 'photos' => $asked->photos->pluck('id'),
            'product' => $asked->product ? $asked->product->only(['id', 'name', 'slug']) + ['image' => $photos[$asked->product_id] ?? null] : null,
            'changes_asked' => $asked->status === 'waiting' && $asked->current()->contains('changes_asked', true),
            'quotes' => $asked->current()->map(function (Quote $q) use ($asked, $photos, $versions) {
                $before = $versions[$q->number]->firstWhere('version', $q->version - 1);

                return $q->only(['id', 'version', 'title', 'description', 'quantity', 'unit_price', 'currency_code', 'unit_price_tzs', 'production_days', 'note', 'product_id', 'changes_asked']) + [
                    'name' => $q->name(), 'state' => $asked->stateOf($q), 'total_tzs' => $q->totalTzs(), 'valid_until' => $q->valid_until->toDateString(),
                    'has_photo' => (bool) $q->photo_path, 'product_image' => $photos[$q->product_id] ?? null, 'sent_at' => $q->created_at,
                    'product' => $q->product?->status === 'active' ? $q->product->only(['name', 'slug']) : null,
                    'order' => $q->state() === 'accepted' ? $q->order?->only(['id', 'order_number', 'order_status', 'payment_status']) : null,
                    'before' => $before?->only(['version', 'unit_price_tzs', 'production_days', 'quantity']),
                ];
            }),
        ];
    }

    /** A private picture: only through the signed-in customer or the admin. */
    public static function file(?string $path, ?string $mime): BinaryFileResponse
    {
        abort_unless($path && Storage::disk('local')->exists($path), 404, 'Photo not found');

        return response()->file(Storage::disk('local')->path($path), ['Content-Type' => $mime, 'X-Content-Type-Options' => 'nosniff', 'Cache-Control' => 'private, max-age=86400']);
    }

    /** With the account go its requests and photos. An order keeps its own lines. */
    public static function forget(User $user): void
    {
        foreach (QuoteRequest::where('user_id', $user->id)->pluck('id') as $id) {
            QuoteRequest::whereKey($id)->delete();
            DB::afterCommit(function () use ($id) {
                Storage::disk('local')->deleteDirectory('quote-requests/'.$id);
                Storage::disk('local')->deleteDirectory('quotes/'.$id);
            });
        }
    }

    /** Nothing left for the customer to choose: we have to look further. */
    private function waitAgain(QuoteRequest $asked): void
    {
        if ($asked->status === 'quoted' && $asked->load('quotes.order')->current()->every(fn (Quote $q) => $q->state() !== 'offered')) {
            $asked->update(['status' => 'waiting', 'waiting_since' => now()]);
        }
    }

    private function refuse(string $why, string $field = 'quote'): never
    {
        throw ValidationException::withMessages([$field => $why]);
    }
}
