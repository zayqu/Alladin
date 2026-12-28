<?php

namespace App\Http\Controllers;

use App\Models\Order;
use App\Models\OrderEmail;
use App\Models\OrderShipmentEvent;
use App\Models\Payment;
use App\Models\PaymentProof;
use App\Services\CustomerNotices;
use App\Services\OrderActivityService;
use App\Services\OrderMailer;
use App\Services\OrderMoves;
use App\Services\OrderPaymentFulfillmentService;
use App\Services\OrderStock;
use App\Services\RefundRecorder;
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
                'stock' => $query->where('o.stock_short', true),
                'email' => $query->whereExists(fn ($q) => $q->selectRaw('1')->from('order_emails as oe')->whereColumn('oe.order_id', 'o.id')->where('oe.status', 'failed')),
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
                'dispatch_problem' => OrderMoves::dispatchProblem(Order::findOrFail($id)),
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

            $staffId = $request->user()?->id;

            DB::transaction(function () use ($id, $data, $staffId) {
                $order = Order::lockForUpdate()->findOrFail($id);
                $oldOrderStatus = $order->order_status;
                if (! empty($data['shipping_location_id'])) {
                    $order->current_shipping_location_id = $data['shipping_location_id'];
                }

                if (! empty($data['order_status'])) {
                    OrderMoves::to($order, $data['order_status']);
                } elseif (! empty($data['shipping_location_id']) && $order->order_status === 'awaiting_fulfillment' && $order->payment_status === 'paid') {
                    OrderMoves::to($order, 'processing');
                }

                $order->save();
                app(OrderStock::class)->follow($order, $oldOrderStatus);

                OrderShipmentEvent::create([
                    'order_id' => $order->id,
                    'shipping_location_id' => $data['shipping_location_id'] ?? null,
                    'note' => $data['note'] ?? null,
                    'created_by_user_id' => $staffId,
                ]);

                OrderActivityService::log(
                    $order,
                    'shipment',
                    null,
                    ! empty($data['shipping_location_id']) ? (string) $data['shipping_location_id'] : null,
                    $data['shipping_location_id'] ?? null,
                    $data['note'] ?? null,
                    $staffId,
                );

                if ($oldOrderStatus !== $order->order_status) {
                    OrderActivityService::log(
                        $order,
                        'order_status',
                        $oldOrderStatus,
                        $order->order_status,
                        null,
                        null,
                        $staffId,
                    );
                }
            });

            return response()->json(['message' => 'Shipment updated'], 200);
        } catch (ValidationException|ModelNotFoundException $e) {
            throw $e;
        } catch (Exception $e) {
            Log::error('Error updating shipment: '.$e->getMessage());

            return response()->json(['error' => 'Error updating shipment'], 500);
        }
    }

    public function markPaymentPaid(Request $request, int $id)
    {
        $request->merge(['payment_status' => 'paid']);

        return $this->updatePaymentStatus($request, $id);
    }

    public function updatePaymentStatus(Request $request, int $id)
    {
        try {
            $data = $request->validate([
                'payment_status' => 'required|string|in:pending,unpaid,paid,refunded',
                'refund_reference' => 'nullable|string|max:120',
            ]);

            $order = Order::find($id);
            if (! $order) {
                return response()->json(['error' => 'Order not found'], 404);
            }

            if ($order->payment_status === $data['payment_status'] && $data['payment_status'] !== 'refunded') {
                return response()->json(['message' => 'Payment status unchanged'], 200);
            }

            $staffId = $request->user()?->id;
            if ($data['payment_status'] === 'refunded') {
                app(RefundRecorder::class)->record($order, $data['refund_reference'] ?? null, $staffId, $request->only(['shipping_refund', 'shipping_refund_note']));

                return response()->json(['message' => 'Refund written down'], 200);
            }
            // A label without proof can be corrected back to paid; a refund with its reference is final.
            if ($order->payment_status === 'refunded' && ($data['payment_status'] !== 'paid' || RefundRecorder::hasReference($order))) {
                return response()->json(['error' => 'This order was refunded. Its payment can no longer be changed.'], 422);
            }
            $oldPaymentStatus = $order->payment_status;
            $oldOrderStatus = $order->order_status;

            DB::transaction(function () use ($order, $data, $staffId, $oldPaymentStatus, $oldOrderStatus) {
                // An unpaid order gets paid: also reduce stock, count the coupon and send the receipt.
                if ($data['payment_status'] === 'paid' && ! in_array($oldPaymentStatus, ['paid', 'refunded'], true) && ! in_array($oldOrderStatus, ['cancelled', 'refunded'], true)) {
                    app(OrderPaymentFulfillmentService::class)->fulfillPaidOrder($order, clearCart: false);
                }

                $order->payment_status = $data['payment_status'];

                if ($data['payment_status'] === 'paid' && in_array($order->order_status, ['pending_payment', 'refunded'], true)) {
                    $order->order_status = 'awaiting_fulfillment';
                }

                $order->save();
                app(OrderStock::class)->follow($order, $oldOrderStatus);

                if ($data['payment_status'] === 'paid') {
                    Payment::where('order_id', $order->id)
                        ->whereIn('status', ['pending', 'processing', 'requires_action', 'refunded'])
                        ->update(['status' => 'completed', 'updated_at' => now()]);
                } elseif (in_array($data['payment_status'], ['pending', 'unpaid'], true)) {
                    Payment::where('order_id', $order->id)
                        ->whereIn('status', ['completed', 'processing', 'requires_action'])
                        ->update(['status' => 'pending', 'updated_at' => now()]);
                }

                OrderActivityService::log(
                    $order,
                    'payment_status',
                    $oldPaymentStatus,
                    $data['payment_status'],
                    null,
                    null,
                    $staffId,
                );

                if ($oldOrderStatus !== $order->order_status) {
                    OrderActivityService::log(
                        $order,
                        'order_status',
                        $oldOrderStatus,
                        $order->order_status,
                        null,
                        null,
                        $staffId,
                    );
                }
            });

            return response()->json(['message' => 'Payment status updated', 'stock_short' => (bool) $order->fresh()->stock_short], 200);
        } catch (ValidationException $e) {
            throw $e;
        } catch (Exception $e) {
            Log::error('Error updating payment status: '.$e->getMessage());

            return response()->json(['error' => 'Error updating payment'], 500);
        }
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

    /** POST /admin/sendOrderEmail/{id}: send the invoice or receipt now, or again. */
    public function sendOrderEmail(Request $request, int $id, OrderMailer $mailer)
    {
        $data = $request->validate(['kind' => 'required|in:invoice,receipt,owner_new,owner_paid,shipping_price,shipping_answer,handover,owner_proof,proof_rejected,message,owner_message', 'ref' => 'nullable|integer|min:0']);
        $email = $mailer->sendNow(Order::findOrFail($id), $data['kind'], (int) ($data['ref'] ?? 0));

        return match ($email->status) {
            'sent' => response()->json(['message' => 'Email sent to '.$email->sent_to]),
            'no_address' => response()->json(['error' => 'This customer has no email address.'], 422),
            'skipped' => response()->json(['message' => 'Not needed any more, so it was not sent']),
            default => response()->json(['error' => 'The email could not be sent. We try again by ourselves.'], 422),
        };
    }
}
