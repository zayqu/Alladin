<?php

namespace App\Services;

use App\Models\Conversation;
use App\Models\Message;
use App\Models\Order;
use App\Models\Product;
use App\Models\QuoteRequest;
use App\Models\User;
use App\Support\SafeUpload;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

/** What reading and writing messages means, the same for the customer and for the shop. */
class Conversations
{
    private const PAGE = 40;

    /** Files one customer may send in a day, so nobody can fill the server. */
    private const FILES_A_DAY = 30;

    /** The one that exists, or a new one that is saved only with its first message. */
    public static function about(int $userId, ?Order $order): Conversation
    {
        return Conversation::firstOrNew(
            ['user_id' => $userId, 'topic' => $order ? 'order-'.$order->id : 'general'],
            ['order_id' => $order?->id],
        );
    }

    public static function aboutRequest(QuoteRequest $asked): Conversation
    {
        return Conversation::firstOrNew(['user_id' => $asked->user_id, 'topic' => 'request-'.$asked->id], ['quote_request_id' => $asked->id]);
    }

    /** Words the shop writes in the customer's name, such as which price to change. */
    public static function note(Conversation $conversation, string $body, int $customerId, string $key): Message
    {
        $conversation = self::saved($conversation);
        $message = $conversation->messages()->create(['from_staff' => false, 'sender_id' => $customerId, 'body' => $body, 'client_key' => $key]);
        $conversation->update(['last_message_at' => now(), 'needs_answer' => true]);
        self::tell($conversation, $message);

        return $message;
    }

    private static function saved(Conversation $conversation): Conversation
    {
        return $conversation->exists ? $conversation
            : Conversation::firstOrCreate($conversation->only(['user_id', 'topic']), $conversation->only(['order_id', 'quote_request_id']));
    }

    /** The newest messages; `after` asks only for what is new, `before` for older ones. Reading marks them as read. */
    public static function read(Conversation $conversation, Request $request, bool $forStaff): array
    {
        $data = $request->validate(['after' => 'nullable|integer|min:0', 'before' => 'nullable|integer|min:1', 'product' => 'nullable|integer|min:1']);
        $rows = collect();
        if ($conversation->exists) {
            $rows = $conversation->messages()->with(['product', 'sender'])
                ->when($data['after'] ?? null, fn (Builder $q, $id) => $q->where('id', '>', $id))
                ->when($data['before'] ?? null, fn (Builder $q, $id) => $q->where('id', '<', $id))
                ->latest('id')->limit(self::PAGE + 1)->get();
        }
        $more = $rows->count() > self::PAGE;
        $rows = $rows->take(self::PAGE)->reverse()->values();

        $column = $forStaff ? 'staff_read_id' : 'customer_read_id';
        $newest = (int) $rows->max('id');
        if ($newest > $conversation->{$column}) {
            // Never back: another device may have read further.
            Conversation::whereKey($conversation->id)->where($column, '<', $newest)->update([$column => $newest]);
        }

        return [
            'messages' => $rows->map(fn (Message $m) => $m->present($forStaff)),
            'more' => $more,
            'order' => $conversation->order?->only(['id', 'order_number', 'order_status']),
            'request' => $conversation->quoteRequest ? ['id' => $conversation->quote_request_id, 'number' => $conversation->quoteRequest->number(), 'what' => $conversation->quoteRequest->what] : null,
            'about' => isset($data['product']) ? Product::where('status', 'active')->find($data['product'])?->only(['id', 'name', 'slug']) : null,
        ];
    }

    public static function send(Conversation $conversation, Request $request, bool $fromStaff): Message
    {
        $data = $request->validate([
            'body' => 'nullable|required_without:file|string|max:2000',
            'file' => 'nullable|file|mimes:jpg,jpeg,png,webp,pdf|max:5120',
            'key' => 'required|string|max:64',
            'product_id' => 'nullable|integer|exists:products,id',
        ], [
            'body.required_without' => 'Write a message or add a photo.',
            'body.max' => 'This message is too long. Send it in two parts.',
            'file.mimes' => 'Send a photo or a PDF.',
            'file.max' => 'This file is too big. The limit is 5 MB.',
            'file.uploaded' => 'This file is too big. Send a smaller photo.',
        ]);
        $file = $request->file('file');
        if ($conversation->exists && $sent = $conversation->messages()->where('client_key', $data['key'])->first()) {
            return $sent;
        }
        if ($file && ! $fromStaff && Message::whereNotNull('file_path')->where('sender_id', $request->user()->id)->where('created_at', '>', now()->subDay())->count() >= self::FILES_A_DAY) {
            throw ValidationException::withMessages(['file' => 'You sent many files today. Write a message, or send this one tomorrow.']);
        }
        $conversation = self::saved($conversation);

        [$path, $mime] = SafeUpload::store($file, 'messages/'.$conversation->id);
        try {
            $message = DB::transaction(function () use ($conversation, $data, $path, $mime, $fromStaff, $request) {
                $message = $conversation->messages()->create([
                    'from_staff' => $fromStaff, 'sender_id' => $request->user()->id, 'body' => trim($data['body'] ?? '') ?: null,
                    'file_path' => $path, 'mime' => $mime, 'product_id' => $data['product_id'] ?? null, 'client_key' => $data['key'],
                ]);
                $conversation->update(['last_message_at' => now(), 'needs_answer' => ! $fromStaff]);

                return $message;
            });
        } catch (UniqueConstraintViolationException) {
            // The same message arrived twice at the same moment.
            $path && Storage::disk('local')->delete($path);

            return $conversation->messages()->where('client_key', $data['key'])->firstOrFail();
        }

        self::tell($conversation, $message);

        return $message;
    }

    private static function tell(Conversation $conversation, Message $message): void
    {
        if (self::worthAnEmail($conversation, $message)) {
            OrderMailer::queue($conversation->order_id, $message->from_staff ? OrderMailer::MESSAGE : OrderMailer::OWNER_MESSAGE, $message->id);
            $message->from_staff && CustomerNotices::message($message);
        }
    }

    /** One email for a row of messages, not one for each: only when nothing else from this side waits unread since an hour. */
    private static function worthAnEmail(Conversation $conversation, Message $message): bool
    {
        $read = (int) $conversation->fresh()->{$message->from_staff ? 'customer_read_id' : 'staff_read_id'};

        return ! $conversation->messages()->where('from_staff', $message->from_staff)->where('id', '>', $read)
            ->where('id', '<', $message->id)->where('created_at', '>', now()->subHour())->exists();
    }

    /** Adds `unread`: messages of the other side that were not opened yet. */
    public static function withUnread(Builder $query, bool $forStaff): Builder
    {
        return $query->withCount(['messages as unread' => fn (Builder $q) => $q->where('from_staff', ! $forStaff)
            ->whereColumn('messages.id', '>', 'conversations.'.($forStaff ? 'staff_read_id' : 'customer_read_id'))]);
    }

    /** The start of the last message, for a list. */
    public static function preview(Conversation $conversation, bool $forStaff): array
    {
        $last = $conversation->lastMessage;

        return [
            'text' => $last?->body ? mb_strimwidth(preg_replace('/\s+/u', ' ', $last->body), 0, 120, '…') : null,
            'file' => $last?->fileKind(),
            'mine' => $last?->from_staff === $forStaff,
            'last_message_at' => $conversation->last_message_at,
            'unread' => (int) $conversation->unread,
        ];
    }

    /** A private file: only through the signed-in customer or the admin. */
    public static function file(Message $message): BinaryFileResponse
    {
        abort_unless($message->file_path && Storage::disk('local')->exists($message->file_path), 404, 'File not found');

        return response()->file(Storage::disk('local')->path($message->file_path), [
            'Content-Type' => $message->mime, 'X-Content-Type-Options' => 'nosniff', 'Cache-Control' => 'private, no-store',
        ]);
    }

    /** With the account go its messages and photos. */
    public static function forget(User $user): void
    {
        foreach (Conversation::where('user_id', $user->id)->pluck('id') as $id) {
            Conversation::whereKey($id)->delete();
            DB::afterCommit(fn () => Storage::disk('local')->deleteDirectory('messages/'.$id));
        }
    }
}
