<?php

namespace App\Http\Controllers;

use App\Models\Order;
use App\Models\PaymentProof;
use App\Services\OrderActivityService;
use App\Services\OrderMailer;
use App\Services\OrderStock;
use App\Support\CheckoutGateways;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

/**
 * A customer who paid by bank transfer sends the receipt or the bank's message inside the order. Staff look in the
 * bank account, then mark the order paid as always, or answer that the money did not arrive. A receipt is easy to
 * fake, so sending one never changes the payment.
 */
class PaymentProofController extends Controller
{
    /** Tries per order, so nobody can fill the server or keep pieces for ever. */
    private const LIMIT = 5;

    public function send(Request $request, int $orderId)
    {
        $data = $request->validate([
            'message' => 'nullable|required_without:file|string|min:4|max:1000',
            'file' => 'nullable|file|mimes:jpg,jpeg,png,webp,pdf|max:5120',
        ], [
            'message.required_without' => 'Add a photo of the receipt, or paste the message from your bank.',
            'file.mimes' => 'Send a photo or a PDF.',
            'file.max' => 'This file is too big. The limit is 5 MB.',
            'file.uploaded' => 'This file is too big. Send a photo of the receipt.',
        ]);
        abort_unless(Order::where('user_id', $request->user()->id)->whereKey($orderId)->exists(), 404, 'Order not found');

        $path = $request->file('file')?->store('payment-proofs/'.$orderId, 'local');
        $answer = DB::transaction(function () use ($orderId, $data, $path, $request) {
            $order = Order::query()->lockForUpdate()->findOrFail($orderId);
            if ($order->order_status !== 'pending_payment' || $order->payment_status === 'paid' || ! CheckoutGateways::needsInstructions((string) $order->payment_method)) {
                return 'This order is not waiting for a bank transfer.';
            }
            $sent = PaymentProof::where('order_id', $orderId)->count();
            if ($sent >= self::LIMIT) {
                return 'You already sent '.self::LIMIT.' messages about this payment. We are checking them.';
            }

            PaymentProof::where('order_id', $orderId)->where('status', 'sent')->update(['status' => 'replaced']);
            $proof = PaymentProof::create([
                'order_id' => $orderId, 'message' => $data['message'] ?? null, 'file_path' => $path,
                'mime' => $path ? $request->file('file')->getMimeType() : null, 'status' => 'sent',
            ]);
            // The pieces stay kept while staff look for the money. Only once, and only if they are still kept.
            $until = OrderStock::holdEnds();
            if ($sent === 0 && $until && $order->reserved_until?->isFuture()) {
                $order->update(['reserved_until' => $until]);
            }

            return $proof;
        });

        if (is_string($answer)) {
            $path && Storage::disk('local')->delete($path);

            return response()->json(['error' => $answer], 422);
        }
        OrderMailer::queue($orderId, OrderMailer::OWNER_PROOF, $answer->id);

        return response()->json(['message' => 'Sent', 'payment_proof' => $answer->present()], 201);
    }

    /** GET /admin/getPaymentProofFile/{id}: a private file, only through the signed-in admin. */
    public function file(int $id)
    {
        $proof = PaymentProof::findOrFail($id);
        abort_unless($proof->file_path && Storage::disk('local')->exists($proof->file_path), 404, 'File not found');

        return response()->file(Storage::disk('local')->path($proof->file_path), [
            'Content-Type' => $proof->mime, 'X-Content-Type-Options' => 'nosniff', 'Cache-Control' => 'private, no-store',
        ]);
    }

    /** POST /admin/rejectPaymentProof/{id}: the money is not in the account. The customer gets an email and can send again. */
    public function reject(Request $request, int $id)
    {
        $data = $request->validate(['answer' => 'required|string|min:4|max:500']);
        $proof = PaymentProof::with('order')->findOrFail($id);
        $done = PaymentProof::whereKey($id)->where('status', 'sent')->update([
            'status' => 'rejected', 'answer' => $data['answer'], 'answered_by' => $request->user()->id, 'answered_at' => now(),
        ]);
        if (! $done) {
            return response()->json(['error' => 'This message was already answered. Open the order again.'], 422);
        }
        OrderActivityService::log($proof->order, 'payment_proof', 'sent', 'rejected', null, $data['answer'], $request->user()->id);
        OrderMailer::queue($proof->order_id, OrderMailer::PROOF_REJECTED, $id);

        return response()->json(['message' => 'The customer is told']);
    }

    /** The one that counts now, for the customer. */
    public static function latest(int $orderId): ?array
    {
        return PaymentProof::where('order_id', $orderId)->latest('id')->first()?->present();
    }
}
