<?php

namespace App\Http\Controllers;

use App\Models\Conversation;
use App\Models\Message;
use App\Models\Order;
use App\Models\QuoteRequest;
use App\Models\User;
use App\Services\Conversations;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/** The shop's side of the messages. A conversation is named by its order ("order-12") or its customer ("customer-5"). */
class AdminConversationController extends Controller
{
    private function find(string $key): Conversation
    {
        [$kind, $id] = explode('-', $key);
        if ($kind === 'request') {
            return Conversations::aboutRequest(QuoteRequest::whereHas('user')->findOrFail($id));
        }
        $order = $kind === 'order' ? Order::findOrFail($id) : null;
        $customer = User::whereIn('role_id', DB::table('roles')->where('name', 'customer')->select('id'))->find($order ? $order->user_id : $id);
        abort_unless($customer !== null, 404, 'This customer has no account, so messages cannot reach them.');

        return Conversations::about($customer->id, $order);
    }

    public function index(Request $request)
    {
        $data = $request->validate(['waiting' => 'nullable|boolean', 'search' => 'nullable|string|max:100']);
        $like = '%'.addcslashes($data['search'] ?? '', '%_\\').'%';
        $rows = Conversations::withUnread(Conversation::query(), true)->with(['lastMessage', 'order', 'user', 'quoteRequest'])->whereHas('user')
            ->when($data['waiting'] ?? false, fn ($q) => $q->where('needs_answer', true))
            ->when($data['search'] ?? null, fn ($q) => $q->where(fn ($q) => $q
                ->whereHas('user', fn ($q) => $q->where('name', 'like', $like)->orWhere('email', 'like', $like)->orWhere('phone', 'like', $like))
                ->orWhereHas('order', fn ($q) => $q->where('order_number', 'like', $like))))
            ->orderByDesc('needs_answer')->orderByDesc('last_message_at')->orderByDesc('id')->paginate(20);

        return response()->json(['conversations' => $rows->through(fn (Conversation $c) => [
            'id' => $c->id, 'key' => $c->staffKey(), 'customer' => $c->user->name, 'order_number' => $c->order?->order_number, 'request_number' => $c->quoteRequest?->number(), 'needs_answer' => $c->needs_answer,
        ] + Conversations::preview($c, true))]);
    }

    public function show(Request $request, string $key)
    {
        $conversation = $this->find($key);

        return response()->json(Conversations::read($conversation, $request, true) + [
            'customer' => User::find($conversation->user_id)->only(['id', 'name', 'email', 'phone', 'country_code']),
            'needs_answer' => (bool) $conversation->needs_answer,
        ]);
    }

    public function send(Request $request, string $key)
    {
        $message = Conversations::send($this->find($key), $request, true);

        return response()->json(['message' => $message->load(['product', 'sender'])->present(true)], 201);
    }

    /** "Thank you" needs no answer: takes the conversation off the waiting list. */
    public function done(string $key)
    {
        $conversation = $this->find($key);
        $conversation->exists && $conversation->update(['needs_answer' => false]);

        return response()->json(['message' => 'Done']);
    }

    public function file(int $id)
    {
        return Conversations::file(Message::findOrFail($id));
    }
}
