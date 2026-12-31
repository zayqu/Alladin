<?php

namespace App\Services;

use App\Models\Order;
use App\Models\ShippingAgent;
use App\Models\ShippingAgentJob;
use App\Models\ShippingQuote;
use App\Support\MoneyConverter;
use App\Support\ShippingChoice;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Agents give Alladin their price for a packed order; staff chooses one and sends the customer Alladin's own price.
 * Once the customer has paid shipping, the chosen agent collects the goods and reports the way.
 */
class ShippingAgents
{
    /** Asks agents about an order, or asks again with corrected sizes. */
    public function ask(int $orderId, array $agentIds, array $packed, int $staffId): void
    {
        $jobs = DB::transaction(function () use ($orderId, $agentIds, $packed, $staffId) {
            $order = Order::lockForUpdate()->findOrFail($orderId);
            if ($order->shipping_by !== ShippingChoice::ALLADIN || $order->payment_status !== 'paid' || ! in_array($order->order_status, ['awaiting_fulfillment', 'processing'], true)) {
                $this->refuse('Ask agents once the order is paid and before it has left. An order for the customer’s own agent needs none.');
            }
            if (ShippingQuote::where('order_id', $order->id)->where('status', 'paid')->exists()) {
                $this->refuse('The customer has already paid the shipping of this order.');
            }
            $jobs = [];
            foreach (ShippingAgent::whereIn('id', $agentIds)->where('is_active', true)->get() as $agent) {
                $jobs[] = ShippingAgentJob::updateOrCreate(['order_id' => $order->id, 'shipping_agent_id' => $agent->id], $packed + [
                    'status' => 'asked', 'asked_by_user_id' => $staffId, 'amount' => null, 'currency_code' => null, 'amount_tzs' => null,
                    'travel_time' => null, 'answer' => null, 'valid_until' => null, 'answered_at' => null,
                ]);
            }

            return $jobs ?: $this->refuse('Choose at least one active agent.');
        });
        foreach ($jobs as $job) {
            OrderMailer::queueAgain($orderId, OrderMailer::AGENT_ASKED, $job->id);
        }
    }

    public function offer(ShippingAgentJob $job, array $data): void
    {
        DB::transaction(function () use ($job, $data) {
            $job = $this->lock($job);
            if (! in_array($job->step(), ['price', 'waiting', 'expired', 'refused'], true)) {
                $this->refuse('This order no longer needs a price.');
            }
            $tzs = MoneyConverter::toTzs((float) $data['amount'], $data['currency_code']) ?? $this->refuse('We cannot use this currency right now. Choose another one.');
            $job->update(['status' => 'offered', 'amount' => $data['amount'], 'currency_code' => $data['currency_code'], 'amount_tzs' => $tzs, 'travel_time' => $data['travel_time'],
                'answer' => $data['note'] ?? null, 'valid_until' => now()->addDays((int) $data['days'])->toDateString(), 'answered_at' => now()]);
        });
        OrderMailer::queueAgain($job->order_id, OrderMailer::OWNER_AGENT, $job->id);
    }

    public function decline(ShippingAgentJob $job, ?string $note): void
    {
        DB::transaction(function () use ($job, $note) {
            $job = $this->lock($job);
            if (! in_array($job->step(), ['price', 'waiting', 'expired'], true)) {
                $this->refuse('This can no longer be changed here. Contact Alladin.');
            }
            $job->update(['status' => 'refused', 'answer' => $note, 'answered_at' => now()]);
        });
    }

    /** The other prices stay open until shipping is paid, in case the customer refuses ours. */
    public function choose(int $orderId, int $jobId): void
    {
        DB::transaction(function () use ($orderId, $jobId) {
            Order::lockForUpdate()->findOrFail($orderId);
            $job = ShippingAgentJob::with('order')->where('order_id', $orderId)->findOrFail($jobId);
            if ($job->step() !== 'waiting') {
                $this->refuse('This price cannot be used any more. Ask the agent again.');
            }
            if (ShippingQuote::where('order_id', $orderId)->where('status', 'paid')->exists()) {
                $this->refuse('Shipping is already paid. The agent can no longer be changed here.');
            }
            ShippingAgentJob::where('order_id', $orderId)->where('status', 'chosen')->update(['status' => 'offered', 'updated_at' => now()]);
            $job->update(['status' => 'chosen']);
        });
    }

    /** The customer paid the shipping: the chosen agent may collect, the others hear that it is over. Call it with the order locked. */
    public static function shippingPaid(Order $order): void
    {
        ShippingAgentJob::where('order_id', $order->id)->whereIn('status', ['asked', 'offered'])->update(['status' => 'closed', 'updated_at' => now()]);
        if ($job = ShippingAgentJob::where('order_id', $order->id)->where('status', 'chosen')->first()) {
            OrderMailer::queueAgain($order->id, OrderMailer::AGENT_GO, $job->id);
        }
    }

    public static function close(Order $order): void
    {
        ShippingAgentJob::where('order_id', $order->id)->whereIn('status', ['asked', 'offered', 'chosen'])->update(['status' => 'closed', 'updated_at' => now()]);
    }

    public function received(ShippingAgentJob $job, int $userId): void
    {
        DB::transaction(function () use ($job, $userId) {
            $job = $this->lock($job);
            if ($job->step() !== 'collect') {
                $this->refuse('These goods cannot be collected now. Refresh the page.');
            }
            if ($job->order->order_status !== 'shipped') {
                app(OrderShipments::class)->update($job->order_id, ['order_status' => 'shipped'], $userId);
            }
            $job->update(['received_at' => now()]);
        });
    }

    public function place(ShippingAgentJob $job, int $placeId, ?string $note, int $userId): void
    {
        $this->onTheWay($job);
        app(OrderShipments::class)->update($job->order_id, ['shipping_location_id' => $placeId, 'note' => $note], $userId);
    }

    public function delivered(ShippingAgentJob $job, int $userId): void
    {
        $this->onTheWay($job);
        if (! DB::table('handover_files')->where('order_id', $job->order_id)->whereNull('deleted_at')->where('created_at', '>=', $job->received_at)->exists()) {
            $this->refuse('First add a photo or the signed paper that shows the customer has the goods.');
        }
        app(OrderShipments::class)->update($job->order_id, ['order_status' => 'delivered'], $userId);
    }

    /** For the staff, on the order page. */
    public static function forOrder(int $orderId): Collection
    {
        return ShippingAgentJob::with(['agent', 'order'])->where('order_id', $orderId)->orderBy('id')->get()->map(fn (ShippingAgentJob $job) => $job->only(['id', 'shipping_agent_id', 'cartons', 'weight_kg', 'volume_m3', 'question',
            'amount', 'currency_code', 'amount_tzs', 'travel_time', 'answer', 'answered_at', 'received_at']) + ['agent' => $job->agent->name, 'step' => $job->step(), 'valid_until' => $job->valid_until?->toDateString()]);
    }

    private function onTheWay(ShippingAgentJob $job): void
    {
        if ($job->fresh('order')->step() !== 'way') {
            $this->refuse('These goods are not on the way with you. Refresh the page.');
        }
    }

    private function lock(ShippingAgentJob $job): ShippingAgentJob
    {
        Order::lockForUpdate()->findOrFail($job->order_id);

        return ShippingAgentJob::with('order')->findOrFail($job->id);
    }

    private function refuse(string $why): never
    {
        throw ValidationException::withMessages(['agent' => $why]);
    }
}
