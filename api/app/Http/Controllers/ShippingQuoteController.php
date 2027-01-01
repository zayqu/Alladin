<?php

namespace App\Http\Controllers;

use App\Models\Order;
use App\Services\OrderMoney;
use App\Services\ShippingQuotes;
use App\Support\DeliveryDetails;
use App\Support\ShippingChoice;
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
        $data = $request->validate(['quote_id' => 'required|integer'] + array_diff_key(OrderMoney::RULES, ['short_reason' => 1]), OrderMoney::MESSAGES);
        $this->quotes->markPaid($orderId, (int) $data['quote_id'], (int) $data['received_tzs'], $data['bank_reference'], $data['received_on'], $request->user()->id);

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

    /** POST customer/useOwnAgent/{orderId}: the same checks as at checkout. */
    public function ownAgent(Request $request, int $orderId)
    {
        $data = $request->validate(['shipping_address_line1' => 'required|string|max:500', 'shipping_city' => 'required|string|max:128'] + array_diff_key(ShippingChoice::RULES, ['shipping_by' => 1, 'shipping_speed' => 1]));
        $order = Order::where('user_id', $request->user()->id)->findOrFail($orderId);
        $data += ['shipping_by' => ShippingChoice::OWN_AGENT, 'customer_name' => $order->customer_name, 'customer_phone' => (string) $order->customer_phone];
        $problems = ShippingChoice::check($data);
        $problems += array_intersect_key(DeliveryDetails::check($data), ['shipping_city' => 1, 'shipping_address_line1' => 1]);
        if (isset($problems['shipping_address_line1'])) {
            $problems['shipping_address_line1'] = ShippingChoice::AGENT_ADDRESS;
        }
        if ($problems !== []) {
            return response()->json(['error' => reset($problems), 'errors' => $problems], 422);
        }
        $this->quotes->useOwnAgent($orderId, array_intersect_key($data, array_flip(['agent_name', 'agent_phone', 'agent_mark', 'shipping_address_line1', 'shipping_city', 'shipping_region', 'shipping_country'])), $request->user()->id);

        return response()->json(['message' => 'Your agent gets the goods']);
    }
}
