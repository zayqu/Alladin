<?php

namespace App\Http\Controllers;

use App\Models\Conversation;
use App\Models\Message;
use App\Models\Order;
use App\Services\Conversations;
use Illuminate\Http\Request;

/**
 * The customer's messages with the shop. Only for people with an account, so both sides know who they talk to.
 * The topic is "general" or the number of one of the customer's own orders.
 */
class ConversationController extends Controller
{
    private function find(Request $request, string $topic): Conversation
    {
        $order = $topic === 'general' ? null : Order::where('user_id', $request->user()->id)->findOrFail((int) $topic);

        return Conversations::about($request->user()->id, $order);
    }

    public function index(Request $request)
    {
        $rows = Conversations::withUnread(Conversation::where('user_id', $request->user()->id), false)
            ->with(['lastMessage', 'order'])->orderByDesc('last_message_at')->limit(100)->get();

        return response()->json(['conversations' => $rows->map(fn (Conversation $c) => [
            'topic' => (string) ($c->order_id ?? 'general'), 'order_number' => $c->order?->order_number,
        ] + Conversations::preview($c, false))]);
    }

    public function unread(Request $request)
    {
        return response()->json(['unread' => (int) Conversations::withUnread(Conversation::where('user_id', $request->user()->id), false)->get()->sum('unread')]);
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
