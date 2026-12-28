<?php

namespace App\Http\Controllers;

use App\Models\Order;
use App\Services\ShippingQuotes;
use Illuminate\Http\Request;

/** The shipping price of an order: staff offer it and see it paid, the customer answers it. */
class ShippingQuoteController extends Controller
{
    public function __construct(private readonly ShippingQuotes $quotes) {}

    /** POST admin/sendShippingQuote/{orderId} */
    public function offer(Request $request, int $orderId)
    {
        $data = $request->validate([
            'amount_tzs' => 'required|integer|min:1|max:9999999999',
            'note' => 'nullable|string|max:300',
            'days' => 'nullable|integer|min:1|max:60',
        ]);
        $this->quotes->offer($orderId, (int) $data['amount_tzs'], $data['note'] ?? null, (int) ($data['days'] ?? 7), $request->user()->id);

        return response()->json(['message' => 'Shipping price sent', 'shipping_quote' => ShippingQuotes::current($orderId)], 201);
    }

    /** POST admin/markShippingPaid/{orderId} */
    public function paid(Request $request, int $orderId)
    {
        $data = $request->validate(['quote_id' => 'required|integer', 'received_tzs' => 'required|integer|min:1|max:9999999999', 'bank_reference' => 'nullable|string|max:120']);
        $this->quotes->markPaid($orderId, (int) $data['quote_id'], (int) $data['received_tzs'], $data['bank_reference'] ?? null, $request->user()->id);

        return response()->json(['message' => 'Shipping marked as paid']);
    }

    /** POST admin/withdrawShippingQuote/{orderId} */
    public function withdraw(Request $request, int $orderId)
    {
        $this->quotes->withdraw($orderId, (int) $request->validate(['quote_id' => 'required|integer'])['quote_id'], $request->user()->id);

        return response()->json(['message' => 'Shipping price taken back']);
    }

    /** POST customer/answerShippingQuote/{orderId} */
    public function answer(Request $request, int $orderId)
    {
        $data = $request->validate(['quote_id' => 'required|integer', 'accept' => 'required|boolean']);
        $customerId = $request->user()->id;
        Order::where('user_id', $customerId)->findOrFail($orderId);
        $this->quotes->answer($orderId, (int) $data['quote_id'], (bool) $data['accept'], $customerId);

        return response()->json(['message' => 'Answer saved', 'shipping_quote' => ShippingQuotes::current($orderId)]);
    }
}
