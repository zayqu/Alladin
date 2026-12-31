<?php

namespace App\Http\Controllers;

use App\Models\HandoverFile;
use App\Models\ShippingAgentJob;
use App\Services\ShippingAgents;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/** The pages of a shipping agent: only the orders this agent was asked about, and no more of them than the work needs. */
class AgentJobController extends Controller
{
    public function __construct(private readonly ShippingAgents $agents) {}

    /** GET agent/getJobs */
    public function index(Request $request)
    {
        $agent = $request->attributes->get('shipping_agent');
        $jobs = ShippingAgentJob::with('order')->where('shipping_agent_id', $agent->id)->whereHas('order')->latest('updated_at')->limit(200)->get();

        return response()->json(['agent' => $agent->only(['name']), 'jobs' => $jobs->map(fn ($job) => $this->present($job))->values()]);
    }

    /** GET agent/getJob/{id} */
    public function show(Request $request, int $id)
    {
        $job = $this->find($request, $id);
        $mine = in_array($job->step(), ['collect', 'way', 'done'], true);
        $order = $job->order;

        return response()->json([
            'job' => $this->present($job) + [
                'items' => DB::table('order_items')->where('order_id', $order->id)->get(['product_name', 'color', 'quantity']),
                // Name, phone and street only for the agent who really ships it.
                'deliver_to' => $mine ? $order->only(['customer_name', 'customer_phone', 'shipping_address_line1', 'shipping_city', 'shipping_region', 'shipping_country', 'shipping_notes']) : null,
                'place_id' => $mine ? $order->current_shipping_location_id : null,
                'files' => $mine ? HandoverController::forOrder($order->id) : [],
            ],
            'places' => $mine ? DB::table('shipping_locations')->whereNull('deleted_at')->where('is_active', true)->orderBy('sort_order')->orderBy('name')->get(['id', 'name']) : [],
            'currencies' => DB::table('currencies')->whereNull('deleted_at')->where('is_active', true)->where('rate_to_tzs', '>', 0)->orderBy('sort_order')->pluck('code'),
        ]);
    }

    /** POST agent/offerPrice/{id} */
    public function offer(Request $request, int $id)
    {
        $data = $request->validate([
            'amount' => 'required|numeric|gt:0|max:9999999999', 'currency_code' => 'required|string|size:3', 'travel_time' => 'required|string|max:60',
            'note' => 'nullable|string|max:500', 'days' => 'required|integer|min:1|max:60',
        ]);
        $this->agents->offer($this->find($request, $id), $data);

        return response()->json(['message' => 'Your price is with Alladin']);
    }

    /** POST agent/refuseJob/{id} */
    public function refuse(Request $request, int $id)
    {
        $this->agents->decline($this->find($request, $id), $request->validate(['note' => 'nullable|string|max:500'])['note'] ?? null);

        return response()->json(['message' => 'Alladin knows that you cannot ship this']);
    }

    /** POST agent/goodsReceived/{id} */
    public function received(Request $request, int $id)
    {
        $this->agents->received($this->find($request, $id), $request->user()->id);

        return response()->json(['message' => 'The customer sees that the goods are on the way']);
    }

    /** POST agent/updatePlace/{id} */
    public function place(Request $request, int $id)
    {
        $data = $request->validate(['shipping_location_id' => 'required|integer|exists:shipping_locations,id,deleted_at,NULL,is_active,1', 'note' => 'nullable|string|max:300']);
        $this->agents->place($this->find($request, $id), (int) $data['shipping_location_id'], $data['note'] ?? null, $request->user()->id);

        return response()->json(['message' => 'The customer sees it now']);
    }

    /** POST agent/goodsDelivered/{id} */
    public function delivered(Request $request, int $id)
    {
        $this->agents->delivered($this->find($request, $id), $request->user()->id);

        return response()->json(['message' => 'Finished. Thank you']);
    }

    /** POST agent/addHandoverFiles/{id} */
    public function addFiles(Request $request, int $id, HandoverController $files)
    {
        $job = $this->find($request, $id);
        abort_unless(in_array($job->step(), ['way', 'done'], true), 422, 'Add photos after you have collected the goods.');

        return $files->add($request, $job->order_id);
    }

    /** GET agent/getHandoverFile/{id}: a file of an order this agent ships. */
    public function file(Request $request, int $id, HandoverController $files)
    {
        $file = HandoverFile::findOrFail($id);
        $job = ShippingAgentJob::with('order')->where('shipping_agent_id', $request->attributes->get('shipping_agent')->id)->where('order_id', $file->order_id)->firstOrFail();
        abort_unless(in_array($job->step(), ['collect', 'way', 'done'], true), 404);

        return $files->staffFile($id);
    }

    private function find(Request $request, int $id): ShippingAgentJob
    {
        return ShippingAgentJob::with('order')->whereHas('order')->where('shipping_agent_id', $request->attributes->get('shipping_agent')->id)->findOrFail($id);
    }

    private function present(ShippingAgentJob $job): array
    {
        $order = $job->order;

        return $job->only(['id', 'cartons', 'weight_kg', 'volume_m3', 'question', 'amount', 'currency_code', 'travel_time', 'answer']) + [
            'step' => $job->step(), 'valid_until' => $job->valid_until?->toDateString(), 'order_number' => $order->order_number, 'express' => $order->shipping_speed === 'express',
            'city' => $order->shipping_city, 'country' => $order->shipping_country, 'updated_at' => $job->updated_at?->toIso8601String(),
        ];
    }
}
