<?php

namespace App\Http\Controllers;

use App\Models\Order;
use App\Models\Payment;
use Exception;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class AdminPaymentController extends Controller
{
    public function getPayments(Request $request)
    {
        try {
            $query = DB::table('payments as p')
                ->join('orders as o', 'p.order_id', '=', 'o.id')
                ->whereNull('p.deleted_at')
                ->whereNull('o.deleted_at')
                ->select(
                    'p.id',
                    'p.order_id',
                    'p.provider',
                    'p.amount_tzs',
                    'p.status',
                    'p.external_reference',
                    'p.raw_payload',
                    'p.created_at',
                    'p.updated_at',
                    'o.order_number',
                    'o.customer_name',
                    'o.customer_email',
                    'o.payment_method',
                    'o.payment_status',
                    'o.order_status',
                    'o.total_tzs as order_total_tzs'
                )
                ->orderByDesc('p.id');

            if ($request->filled('search')) {
                $s = '%'.$request->search.'%';
                $query->where(function ($q) use ($s) {
                    $q->where('o.order_number', 'like', $s)
                        ->orWhere('o.customer_name', 'like', $s)
                        ->orWhere('p.external_reference', 'like', $s);
                });
            }

            if ($request->filled('status')) {
                $query->where('p.status', $request->status);
            }

            if ($request->filled('date_from')) {
                $query->whereDate('p.created_at', '>=', $request->date_from);
            }
            if ($request->filled('date_to')) {
                $query->whereDate('p.created_at', '<=', $request->date_to);
            }

            if ($request->filled('payment_method')) {
                $method = $request->payment_method;
                if ($method === 'credit_card') {
                    $query->whereIn('o.payment_method', ['azampay', 'paypal', 'selcom']);
                } elseif ($method === 'cash') {
                    $query->whereIn('o.payment_method', ['cash_on_delivery', 'manual_transfer']);
                } else {
                    $query->where('o.payment_method', $method);
                }
            }

            $payments = $query->paginate(min(max((int) $request->input('per_page', 30), 1), 200));

            $summary = [
                'volume_completed_tzs' => (float) DB::table('payments')->whereNull('deleted_at')->where('status', 'completed')->sum('amount_tzs'),
                'count_completed' => (int) DB::table('payments')->whereNull('deleted_at')->where('status', 'completed')->count(),
                'count_pending' => (int) DB::table('payments')->whereNull('deleted_at')->where('status', 'pending')->count(),
                'count_failed' => (int) DB::table('payments')->whereNull('deleted_at')->where('status', 'failed')->count(),
                'count_refunded' => (int) DB::table('payments')->whereNull('deleted_at')->where('status', 'refunded')->count(),
            ];

            return response()->json([
                'message' => 'Payments fetched',
                'payments' => $payments,
                'summary' => $summary,
            ], 200);
        } catch (Exception $e) {
            Log::error('getPayments: '.$e->getMessage());

            return response()->json(['error' => 'Error fetching payments'], 500);
        }
    }

    public function getPayment(int $id)
    {
        try {
            $row = DB::table('payments as p')
                ->join('orders as o', 'p.order_id', '=', 'o.id')
                ->whereNull('p.deleted_at')
                ->whereNull('o.deleted_at')
                ->where('p.id', $id)
                ->select(
                    'p.*',
                    'o.order_number',
                    'o.customer_name',
                    'o.customer_email',
                    'o.customer_phone',
                    'o.payment_method',
                    'o.payment_status',
                    'o.order_status',
                    'o.subtotal_tzs',
                    'o.shipping_fee_tzs',
                    'o.total_tzs as order_total_tzs',
                    'o.shipping_city',
                    'o.shipping_country'
                )
                ->first();

            if (! $row) {
                return response()->json(['error' => 'Not found'], 404);
            }

            return response()->json([
                'message' => 'Payment fetched',
                'payment' => $row,
            ], 200);
        } catch (Exception $e) {
            Log::error('getPayment: '.$e->getMessage());

            return response()->json(['error' => 'Error fetching payment'], 500);
        }
    }

    /**
     * Admin: mark payment + parent order as refunded (single payment row per checkout in this codebase).
     */
    public function refundPayment(int $id)
    {
        try {
            $payment = Payment::query()->whereNull('deleted_at')->find($id);
            if (! $payment) {
                return response()->json(['error' => 'Payment not found'], 404);
            }

            if ($payment->status === 'refunded') {
                return response()->json(['error' => 'Already refunded'], 422);
            }

            DB::transaction(function () use ($payment) {
                $payment->status = 'refunded';
                $payment->save();

                $order = Order::find($payment->order_id);
                if ($order) {
                    $order->payment_status = 'refunded';
                    $order->order_status = 'refunded';
                    $order->save();
                }
            });

            return response()->json(['message' => 'Payment marked refunded'], 200);
        } catch (Exception $e) {
            Log::error('refundPayment: '.$e->getMessage());

            return response()->json(['error' => 'Error refunding payment'], 500);
        }
    }
}
