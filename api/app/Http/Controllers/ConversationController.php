<?php

namespace App\Http\Controllers;

use App\Models\Conversation;
use App\Models\Message;
use App\Models\Order;
use App\Models\QuoteRequest;
use App\Services\Conversations;
use App\Services\CustomerNotices;
use Illuminate\Http\Request;

/**
 * The customer's messages with the shop. Only for people with an account, so both sides know who they talk to.
 * The topic is "general", the number of one of the customer's own orders, or "request-" and the number of a price request.
 */
class ConversationController extends Controller
{
    private function find(Request $request, string $topic): Conversation
    {
        if (str_starts_with($topic, 'request-')) {
            return Conversations::aboutRequest(QuoteRequest::where('user_id', $request->user()->id)->findOrFail((int) substr($topic, 8)));
        }
        $order = $topic === 'general' ? null : Order::where('user_id', $request->user()->id)->findOrFail((int) $topic);

        return Conversations::about($request->user()->id, $order);
    }

    public function index(Request $request)
    {
        $rows = Conversations::withUnread(Conversation::where('user_id', $request->user()->id), false)
            ->with(['lastMessage', 'order', 'quoteRequest'])->orderByDesc('last_message_at')->limit(100)->get();

        return response()->json(['conversations' => $rows->map(fn (Conversation $c) => [
            'topic' => $c->customerKey(), 'order_number' => $c->order?->order_number, 'request_number' => $c->quoteRequest?->number(),
        ] + Conversations::preview($c, false))]);
    }

    public function unread(Request $request)
    {
        return response()->json(['unread' => (int) Conversations::withUnread(Conversation::where('user_id', $request->user()->id), false)->get()->sum('unread'), 'notices' => CustomerNotices::unread($request->user())]);
    }

    public function show(Request $request, string $topic)
    {
        return response()->json(Conversations::read($this->find($request, $topic), $request, false));
    }

    public function send(Request $request, string $topic)
    {
        $message = Conversations::send($this->find($request, $topic), $request, false);

        return response()->json(['message' => $message->load('product')->present(false)], 201);
    }

    public function file(Request $request, int $id)
    {
        return Conversations::file(Message::whereHas('conversation', fn ($q) => $q->where('user_id', $request->user()->id))->findOrFail($id));
    }
}
