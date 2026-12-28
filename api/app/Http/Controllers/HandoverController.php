<?php

namespace App\Http\Controllers;

use App\Models\HandoverFile;
use App\Models\Order;
use App\Services\OrderActivityService;
use App\Services\OrderMailer;
use App\Support\SafeUpload;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;

/** Proof that the goods were handed over. Staff adds it to the order; only that customer and the team can open it. */
class HandoverController extends Controller
{
    private const PER_ORDER = 30;

    /** POST /admin/addHandoverFiles/{orderId} */
    public function add(Request $request, int $orderId)
    {
        $data = $request->validate([
            'files' => 'required|array|min:1|max:6',
            'files.*' => 'file|mimes:jpg,jpeg,png,webp,pdf|max:5120',
            'note' => 'nullable|string|max:300',
        ], [
            'files.required' => 'Choose a photo or a PDF first.',
            'files.max' => 'Send up to 6 files at a time.',
            'files.*.mimes' => 'Send photos or PDF files.',
            'files.*.max' => 'One of these files is too big. The limit is 5 MB.',
            'files.*.uploaded' => 'One of these files is too big. The limit is 5 MB.',
        ]);
        $order = Order::findOrFail($orderId);
        if ($order->payment_status !== 'paid' || ! in_array($order->order_status, ['processing', 'shipped', 'delivered'], true)) {
            return response()->json(['error' => 'Add this once the order is paid and packed.'], 422);
        }

        $kept = [];
        try {
            foreach ($request->file('files') as $file) {
                $kept[] = SafeUpload::store($file, 'handover/'.$orderId, 'files');
            }
            $last = DB::transaction(function () use ($order, $kept, $data, $request) {
                Order::lockForUpdate()->findOrFail($order->id);
                if (HandoverFile::where('order_id', $order->id)->count() + count($kept) > self::PER_ORDER) {
                    throw ValidationException::withMessages(['files' => 'An order can keep '.self::PER_ORDER.' files.']);
                }
                foreach ($kept as [$path, $mime]) {
                    $last = HandoverFile::create(['order_id' => $order->id, 'file_path' => $path, 'mime' => $mime, 'note' => $data['note'] ?? null, 'added_by' => $request->user()->id]);
                }
                OrderActivityService::log($order, 'handover', null, (string) count($kept), null, $data['note'] ?? null, $request->user()->id);

                return $last;
            });
        } catch (\Throwable $e) {
            Storage::disk('local')->delete(array_column($kept, 0));
            throw $e;
        }
        OrderMailer::queue($order->id, OrderMailer::HANDOVER, $last->id);

        return response()->json(['message' => 'Saved. The customer can see it now', 'handover' => self::forOrder($orderId)], 201);
    }

    /** POST /admin/removeHandoverFile/{id}: added to the wrong order, for example. */
    public function remove(Request $request, int $id)
    {
        $file = HandoverFile::with('order')->findOrFail($id);
        $file->update(['removed_by' => $request->user()->id]);
        $file->delete();
        OrderActivityService::log($file->order, 'handover', null, 'removed', null, $file->note, $request->user()->id, showToCustomer: false);

        return response()->json(['message' => 'Taken away', 'handover' => self::forOrder($file->order_id)]);
    }

    /** GET /admin/getHandoverFile/{id} */
    public function staffFile(int $id)
    {
        return $this->answer(HandoverFile::findOrFail($id));
    }

    /** GET /customer/getHandoverFile/{id}: only of the customer's own order. */
    public function customerFile(Request $request, int $id)
    {
        return $this->answer(HandoverFile::whereHas('order', fn ($q) => $q->where('user_id', $request->user()->id))->findOrFail($id));
    }

    public static function forOrder(int $orderId): Collection
    {
        return HandoverFile::where('order_id', $orderId)->orderBy('id')->get()->map->present();
    }

    private function answer(HandoverFile $file)
    {
        abort_unless(Storage::disk('local')->exists($file->file_path), 404, 'File not found');

        return response()->file(Storage::disk('local')->path($file->file_path), [
            'Content-Type' => $file->mime, 'X-Content-Type-Options' => 'nosniff', 'Cache-Control' => 'private, no-store',
        ]);
    }
}
