<?php

namespace App\Http\Controllers;

use App\Models\Order;
use App\Models\OrderEmail;
use App\Models\Payment;
use App\Models\PaymentProof;
use App\Services\CustomerNotices;
use App\Services\OrderActivityService;
use App\Services\OrderMailer;
use App\Services\OrderMoney;
use App\Services\OrderMoves;
use App\Services\OrderShipments;
use App\Services\OrderStock;
use App\Services\RefundRecorder;
use App\Services\ShippingAgents;
use App\Services\ShippingQuotes;
use App\Support\OrderRoute;
use App\Support\ProductPhotos;
use Exception;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\ValidationException;

class OrderAdminController extends Controller
{
    public function getOrders(Request $request)
    {
        try {
            $query = DB::table('orders as o')
                ->leftJoin('users as u', 'o.user_id', '=', 'u.id')
                ->leftJoin('currencies as cur', 'o.currency_id', '=', 'cur.id')
                ->leftJoin('shipping_locations as sl', 'o.current_shipping_location_id', '=', 'sl.id')
                ->whereNull('o.deleted_at')
                ->select(
                    'o.*',
                    'u.name as user_name',
                    'u.email as user_email',
                    'cur.code as currency_code',
                    'cur.symbol as currency_symbol',
                    'sl.name as shipping_location_name'
                );

            if ($request->filled('search')) {
                $s = '%'.$request->search.'%';
                $query->where(function ($q) use ($s) {
                    $q->where('o.order_number', 'like', $s)
                        ->orWhere('o.customer_name', 'like', $s)
                        ->orWhere('o.customer_phone', 'like', $s);
                });
            }

            $statusFilter = $request->input('order_status', $request->input('status'));
            if ($statusFilter) {
                $query->where('o.order_status', $statusFilter);
            }

            match ($request->input('needs')) {
                'agent' => ShippingQuotes::needingPrice($query)->whereExists(fn ($q) => $q->selectRaw('1')->from('shipping_agent_jobs as j')->whereColumn('j.order_id', 'o.id')->where('j.status', 'offered')),
                'stock' => $query->where('o.stock_short', true),
                'email' => $query->whereExists(fn ($q) => $q->selectRaw('1')->from('order_emails as oe')->whereColumn('oe.order_id', 'o.id')->where('oe.status', 'failed')),
                'money_back' => OrderMoney::toGiveBack($query),
                'proof' => $query->where('o.order_status', 'pending_payment')->whereExists(fn ($q) => $q->selectRaw('1')->from('payment_proofs as pp')->whereColumn('pp.order_id', 'o.id')->where('pp.status', 'sent')),
                default => null,
            };

            match ($request->input('shipping')) {
                'needs_price' => ShippingQuotes::needingPrice($query),
                'accepted' => ShippingQuotes::awaitingMoney($query),
                'ready' => ShippingQuotes::readyToShip($query),
                default => null,
            };

            $orders = $query->orderBy('o.id', 'desc')->paginate(30);

            return response()->json([
                'message' => 'Orders fetched successfully',
                'orders' => $orders,
            ], 200);
        } catch (Exception $e) {
            Log::error('Error fetching orders: '.$e->getMessage());

            return response()->json(['error' => 'Error fetching orders'], 500);
        }
    }

    public function getOrder(int $id)
    {
        try {
            $order = DB::table('orders as o')
                ->leftJoin('users as u', 'o.user_id', '=', 'u.id')
                ->leftJoin('currencies as cur', 'o.currency_id', '=', 'cur.id')
                ->leftJoin('shipping_locations as sl', 'o.current_shipping_location_id', '=', 'sl.id')
                ->whereNull('o.deleted_at')
                ->where('o.id', $id)
                ->select(
                    'o.*',
                    'u.name as user_name',
                    'u.email as user_email',
                    'cur.code as currency_code',
                    'cur.symbol as currency_symbol',
                    'sl.name as shipping_location_name'
                )
                ->first();

            if (! $order) {
                return response()->json(['error' => 'Order not found'], 404);
            }

            $items = DB::table('order_items')
                ->where('order_id', $id)
                ->whereNull('deleted_at')
                ->get();
            ProductPhotos::onLines($items, 'photo');

            $payments = DB::table('payments')
                ->where('order_id', $id)
                ->whereNull('deleted_at')
                ->orderBy('id', 'desc')
                ->get();

            $events = DB::table('order_shipment_events as e')
                ->leftJoin('shipping_locations as sl', 'e.shipping_location_id', '=', 'sl.id')
                ->where('e.order_id', $id)
                ->whereNull('e.deleted_at')
                ->select('e.*', 'sl.name as location_name')
                ->orderBy('e.created_at', 'desc')
                ->get();

            return response()->json([
                'message' => 'Order fetched successfully',
                'order' => $order,
                'items' => $items,
                'payments' => $payments,
                'shipment_events' => $events,
                'shipping_quote' => ShippingQuotes::current($id),
                'shipping_quotes' => ShippingQuotes::all($id),
                'route' => OrderRoute::of($order),
                'handover' => HandoverController::forOrder($id),
                'agent_jobs' => ShippingAgents::forOrder($id),
                'dispatch_problem' => OrderMoves::dispatchProblem(Order::findOrFail($id)),
                'waits_for_goods' => Order::findOrFail($id)->waitsForGoods(),
                'money' => OrderMoney::state(Order::findOrFail($id)),
                'receipts' => OrderMoney::lines($id),
                'payment_proofs' => PaymentProof::where('order_id', $id)->latest('id')->get()->map->present(),
                'activity_logs' => OrderActivityService::adminLogsForOrder($id),
                'emails' => OrderEmail::where('order_id', $id)->orderBy('id')->get(['id', 'kind', 'ref', 'sent_to', 'status', 'attempts', 'next_try_at', 'sent_at', 'created_at']),
            ], 200);
        } catch (Exception $e) {
            Log::error('Error fetching order: '.$e->getMessage());

            return response()->json(['error' => 'Error fetching order'], 500);
        }
    }

    public function updateOrderShipment(Request $request, int $id)
    {
        try {
            $data = $request->validate([
                'shipping_location_id' => 'nullable|integer|exists:shipping_locations,id',
                'order_status' => 'nullable|string|in:processing,shipped,delivered',
                'note' => 'nullable|string|max:2000',
            ]);

            app(OrderShipments::class)->update($id, $data, $request->user()?->id);

            return response()->json(['message' => 'Shipment updated'], 200);
        } catch (ValidationException|ModelNotFoundException $e) {
            throw $e;
        } catch (Exception $e) {
            Log::error('Error updating shipment: '.$e->getMessage());

            return response()->json(['error' => 'Error updating shipment'], 500);
        }
    }

    public function markPaymentPaid(Request $request, int $id, OrderMoney $money)
    {
        $request->merge(['payment_status' => 'paid']);

        return $this->updatePaymentStatus($request, $id, $money);
    }

    /**
     * PUT /admin/updateOrderPaymentStatus/{id}. "paid" needs the money as the bank shows it, see OrderMoney; the only
     * exception is an old order that says refunded without any proof, which is set back.
     */
    public function updatePaymentStatus(Request $request, int $id, OrderMoney $money)
    {
        $data = $request->validate([
            'payment_status' => 'required|string|in:pending,unpaid,paid,refunded',
            'refund_reference' => 'nullable|string|max:120',
        ]);
        $order = Order::find($id);
        if (! $order) {
            return response()->json(['error' => 'Order not found'], 404);
        }
        $to = $data['payment_status'];
        $staffId = $request->user()?->id;
        if ($to === 'refunded') {
            app(RefundRecorder::class)->record($order, $data['refund_reference'] ?? null, $staffId, $request->only(['shipping_refund', 'shipping_refund_note']));

            return response()->json(['message' => 'Refund written down'], 200);
        }
        if ($to === 'paid' && in_array($order->payment_status, ['pending', 'unpaid', 'failed'], true)) {
            return $this->moneyArrived($request, $id, $money);
        }

        // Decided on the order as it is now, not as it was when the page was opened.
        $changed = DB::transaction(function () use ($id, $to, $staffId) {
            $order = Order::lockForUpdate()->findOrFail($id);
            $old = $order->only(['payment_status', 'order_status']);
            if ($old['payment_status'] === $to) {
                return false;
            }
            // A label without proof can be corrected back to paid; a refund with its reference is final.
            if ($old['payment_status'] === 'refunded' && ($to !== 'paid' || RefundRecorder::hasReference($order))) {
                throw ValidationException::withMessages(['payment_status' => 'This order was refunded. Its payment can no longer be changed.']);
            }
            if ($to === 'paid' && $old['payment_status'] !== 'refunded') {
                throw ValidationException::withMessages(['payment_status' => 'This order just changed. Load the page again.']);
            }

            $order->payment_status = $to;
            if ($to === 'paid' && in_array($order->order_status, ['pending_payment', 'refunded'], true)) {
                $order->order_status = 'awaiting_fulfillment';
            }
            $order->save();
            app(OrderStock::class)->follow($order, $old['order_status']);

            $payments = Payment::where('order_id', $order->id);
            if ($to === 'paid') {
                $payments->whereIn('status', ['pending', 'processing', 'requires_action', 'refunded'])->update(['status' => 'completed', 'updated_at' => now()]);
            } else {
                OrderMoney::takeBack($order, $staffId);
                $payments->whereIn('status', ['completed', 'processing', 'requires_action'])->update(['status' => 'pending', 'updated_at' => now()]);
            }
            foreach ($old as $what => $before) {
                if ($before !== $order->{$what}) {
                    OrderActivityService::log($order, $what, $before, $order->{$what}, null, null, $staffId);
                }
            }

            return true;
        });

        return response()->json($changed ? ['message' => 'Payment status updated', 'stock_short' => (bool) $order->fresh()->stock_short] : ['message' => 'Payment status unchanged'], 200);
    }

    /** POST /admin/recordOrderMoney/{id}: money for the goods that arrived in the bank, also when it is a part or too much. */
    public function moneyArrived(Request $request, int $id, OrderMoney $money)
    {
        $state = $money->arrived($id, $request->validate(OrderMoney::RULES, OrderMoney::MESSAGES), $request->user()?->id);

        return response()->json(['message' => $state['paid'] ? 'The order is paid' : 'Saved. A part of the money is still missing', 'money' => $state, 'stock_short' => (bool) Order::find($id)?->stock_short]);
    }

    /** POST /admin/recordOrderMoneyBack/{id}: extra money that was already sent back to the customer. */
    public function moneyWentBack(Request $request, int $id, OrderMoney $money)
    {
        $rules = OrderMoney::RULES;
        unset($rules['short_reason']);

        return response()->json(['message' => 'Written down', 'money' => $money->wentBack($id, $request->validate($rules, OrderMoney::MESSAGES), $request->user()?->id)]);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // PUT /admin/updateOrderStatus/{id}
    // ─────────────────────────────────────────────────────────────────────────
    public function updateOrderStatus(Request $request, int $id)
    {
        try {
            $data = $request->validate([
                'order_status' => 'required|string|in:pending_payment,awaiting_fulfillment,processing,shipped,delivered,cancelled',
            ]);

            [$order, $oldStatus] = DB::transaction(function () use ($id, $data) {
                $order = Order::lockForUpdate()->findOrFail($id);
                $oldStatus = $order->order_status;
                if ($oldStatus !== $data['order_status']) {
                    OrderMoves::to($order, $data['order_status']);
                    $order->save();
                    app(OrderStock::class)->follow($order, $oldStatus);
                }

                return [$order, $oldStatus];
            });
            if ($oldStatus === $data['order_status']) {
                return response()->json(['message' => 'Order status unchanged'], 200);
            }

            OrderActivityService::log(
                $order,
                'order_status',
                $oldStatus,
                $data['order_status'],
                null,
                null,
                $request->user()?->id,
            );

            return response()->json(['message' => 'Order status updated successfully'], 200);
        } catch (ValidationException|ModelNotFoundException $e) {
            throw $e;
        } catch (Exception $e) {
            Log::error('updateOrderStatus: '.$e->getMessage());

            return response()->json(['error' => 'Error updating order status'], 500);
        }
    }

    /** POST /admin/confirmOrderGoods/{id}: goods made or bought for this customer are all here, and a person looked at them. */
    public function confirmGoods(Request $request, int $id)
    {
        $request->validate(['all_here' => 'required|accepted']);
        DB::transaction(function () use ($request, $id) {
            $order = Order::lockForUpdate()->findOrFail($id);
            if (! $order->waitsForGoods()) {
                return;
            }
            if ($order->payment_status !== 'paid' || ! in_array($order->order_status, ['awaiting_fulfillment', 'processing'], true)) {
                throw ValidationException::withMessages(['all_here' => 'This can be said once the order is paid and not cancelled.']);
            }
            $order->forceFill(['goods_checked_at' => now(), 'goods_checked_by_user_id' => $request->user()->id])->save();
            OrderActivityService::log($order, 'goods_checked', null, null, null, null, $request->user()->id, showToCustomer: false);
        });

        return response()->json(['message' => 'Saved. You can pack the order now']);
    }

    /** POST /admin/takeOrderStock/{id}: the pieces that were missing are back in stock. */
    public function takeOrderStock(int $id, OrderStock $stock)
    {
        $order = Order::findOrFail($id);
        if (! $order->stock_short) {
            return response()->json(['message' => 'This order already has its pieces']);
        }
        $stock->take($order);
        if (! $order->fresh()->stock_short) {
            CustomerNotices::piecesAreHere($order);
        }

        return $order->fresh()->stock_short
            ? response()->json(['error' => 'There are still not enough pieces. Raise the stock of the product first.'], 422)
            : response()->json(['message' => 'The pieces are taken from the stock']);
    }

    /** POST /admin/sendLateEmails: ten emails at a time, so the answer comes in time. */
    public function sendLateEmails(OrderMailer $mailer)
    {
        $before = OrderMailer::late()->count();
        $mailer->retryDue(10);
        $left = OrderMailer::late()->count();

        return response()->json(['message' => match (true) {
            $left === 0 => 'Done. No email is late any more',
            $left < $before => "Some emails are done, {$left} still wait. Press again",
            default => 'The emails still cannot leave. We keep trying. Check the email settings if this goes on',
        }, 'left' => $left]);
    }

    /** POST /admin/sendOrderEmail/{id}: send the invoice or receipt now, or again. */
    public function sendOrderEmail(Request $request, int $id, OrderMailer $mailer)
    {
        $data = $request->validate(['kind' => 'required|in:invoice,receipt,owner_new,owner_paid,shipping_price,shipping_answer,handover,owner_proof,proof_rejected,part_paid,review,message,owner_message', 'ref' => 'nullable|integer|min:0']);
        $email = $mailer->sendNow(Order::findOrFail($id), $data['kind'], (int) ($data['ref'] ?? 0));

        return match ($email->status) {
            'sent' => response()->json(['message' => 'Email sent to '.$email->sent_to]),
            'no_address' => response()->json(['error' => 'This customer has no email address.'], 422),
            'skipped' => response()->json(['message' => 'Not needed any more, so it was not sent']),
            default => response()->json(['error' => 'The email could not be sent. We try again by ourselves.'], 422),
        };
    }
}
