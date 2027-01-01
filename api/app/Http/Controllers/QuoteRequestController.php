<?php

namespace App\Http\Controllers;

use App\Models\Conversation;
use App\Models\Quote;
use App\Models\QuoteRequest;
use App\Models\QuoteRequestPhoto;
use App\Services\Conversations;
use App\Services\QuoteRequests;
use App\Support\MoneyConverter;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/** The customer's own requests for a price. */
class QuoteRequestController extends Controller
{
    /** Older ones come with `before`, the smallest id on screen. */
    private const PAGE = 100;

    public function __construct(private readonly QuoteRequests $requests) {}

    private function find(Request $request, int $id): QuoteRequest
    {
        return QuoteRequest::where('user_id', $request->user()->id)->findOrFail($id);
    }

    public function index(Request $request)
    {
        $before = $request->validate(['before' => 'nullable|integer|min:1'])['before'] ?? null;
        $rows = QuoteRequest::where('user_id', $request->user()->id)->when($before, fn ($q) => $q->where('id', '<', $before))->with(['photos', 'quotes.order'])->latest('id')->limit(self::PAGE + 1)->get();

        return response()->json(['requests' => $rows->take(self::PAGE)->map(fn (QuoteRequest $r) => QuoteRequests::row($r)), 'more' => $rows->count() > self::PAGE]);
    }

    public function show(Request $request, int $id)
    {
        $asked = $this->find($request, $id);
        $chat = Conversations::withUnread(Conversation::where('quote_request_id', $asked->id), false)->first();

        return response()->json(['request' => QuoteRequests::whole($asked) + ['unread' => (int) $chat?->unread]]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'what' => 'required|string|max:200',
            'details' => 'nullable|string|max:2000',
            'quantity' => 'required|integer|min:1|max:10000000',
            'unit' => 'required|string|max:24',
            'target_price' => 'nullable|numeric|min:0.01|max:1000000000',
            'target_currency' => 'nullable|required_with:target_price|string|size:3',
            'deliver_country' => ['required', 'string', Rule::in(array_values(config('delivery.countries')))],
            'deliver_city' => 'required|string|max:128',
            'needed_by' => 'nullable|date|after:today|before:+3 years',
            'product_id' => 'nullable|integer|exists:products,id',
            'client_key' => 'required|string|max:64',
            'photos' => 'nullable|array|max:5',
            'photos.*' => 'image|mimes:jpg,jpeg,png,webp|max:5120',
        ], [
            'what.required' => 'Say what you need.',
            'quantity.*' => 'Write how many you need.',
            'deliver_country.*' => 'Choose a country from the list.',
            'deliver_city.required' => 'Write the city.',
            'needed_by.*' => 'Choose a date after today.',
            'photos.max' => 'Send up to 5 photos.',
            'photos.*.uploaded' => 'A photo is too big. The limit is 5 MB.',
            'photos.*.*' => 'Send photos up to 5 MB.',
        ]);
        if (isset($data['target_currency']) && ! MoneyConverter::isKnownCurrency($data['target_currency'])) {
            unset($data['target_price'], $data['target_currency']);
        }
        unset($data['photos']);
        $asked = $this->requests->ask($request->user(), $data, $request->file('photos') ?? []);

        return response()->json(['id' => $asked->id, 'number' => $asked->number()], 201);
    }

    public function answer(Request $request, int $id)
    {
        $data = $request->validate([
            'quote_id' => 'required|integer', 'answer' => 'required|in:decline,changes,update',
            'parts' => 'nullable|array|max:5', 'parts.*' => 'string|max:40', 'details' => 'nullable|string|max:1000',
        ]);
        if ($data['answer'] === 'changes' && empty($data['parts']) && blank($data['details'] ?? null)) {
            return response()->json(['errors' => ['details' => ['Say what should change.']]], 422);
        }
        $asked = $this->find($request, $id);
        $this->requests->answer($asked, (int) $data['quote_id'], $data['answer'], $data['parts'] ?? [], $data['details'] ?? null);

        return $this->show($request, $id);
    }

    public function close(Request $request, int $id)
    {
        $this->requests->close($this->find($request, $id)->id, 'You closed this request');

        return $this->show($request, $id);
    }

    public function photo(Request $request, int $id)
    {
        $photo = QuoteRequestPhoto::whereHas('request', fn ($q) => $q->where('user_id', $request->user()->id))->findOrFail($id);

        return QuoteRequests::file($photo->path, $photo->mime);
    }

    public function quotePhoto(Request $request, int $id)
    {
        $quote = Quote::whereHas('request', fn ($q) => $q->where('user_id', $request->user()->id))->findOrFail($id);

        return QuoteRequests::file($quote->photo_path, $quote->photo_mime);
    }
}
