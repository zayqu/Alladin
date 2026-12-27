<?php

namespace App\Http\Controllers;

use App\Models\Quote;
use App\Models\QuoteRequest;
use App\Models\QuoteRequestPhoto;
use App\Services\QuoteRequests;
use App\Support\MoneyConverter;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/** The shop's side: read what customers ask for, and send prices. */
class AdminQuoteRequestController extends Controller
{
    public function __construct(private readonly QuoteRequests $requests) {}

    public function index(Request $request)
    {
        $data = $request->validate(['status' => 'nullable|in:waiting,quoted,ordered,closed', 'search' => 'nullable|string|max:100']);
        $search = $data['search'] ?? '';
        $like = '%'.addcslashes($search, '%_\\').'%';
        $id = preg_match('/^\s*(?:SR-)?(\d{4,9})\s*$/i', $search, $found) ? (int) $found[1] - 1000 : null;
        $rows = QuoteRequest::with(['photos', 'quotes.order', 'user'])->whereHas('user')
            ->when($data['status'] ?? null, fn ($q, $status) => $q->where('status', $status))
            ->when($search !== '', fn ($q) => $q->where(fn ($q) => $q->where('what', 'like', $like)
                ->when($id, fn ($q) => $q->orWhere('id', $id))
                ->orWhereHas('user', fn ($q) => $q->where('name', 'like', $like)->orWhere('email', 'like', $like))))
            ->orderByRaw("CASE WHEN status = 'waiting' THEN 0 ELSE 1 END")->orderByRaw("CASE WHEN status = 'waiting' THEN waiting_since END")->orderByDesc('id')->paginate(20);

        return response()->json(['requests' => $rows->through(fn (QuoteRequest $r) => QuoteRequests::row($r) + ['customer' => $r->user->name])]);
    }

    public function show(int $id)
    {
        $asked = QuoteRequest::with('user')->whereHas('user')->findOrFail($id);

        return response()->json([
            'request' => QuoteRequests::whole($asked) + ['customer' => $asked->user->only(['id', 'name', 'email', 'phone', 'country_code'])],
            'currencies' => DB::table('currencies')->whereNull('deleted_at')->where('is_active', true)->orderBy('code')->get(['code', 'rate_to_tzs']),
        ]);
    }

    public function offer(Request $request, int $id)
    {
        $data = $request->validate([
            'quote_id' => 'nullable|integer',
            'product_id' => 'nullable|integer|exists:products,id',
            'title' => 'required|string|max:191',
            'description' => 'nullable|string|max:500',
            'quantity' => 'required|integer|min:1|max:10000000',
            'unit_price' => 'required|numeric|min:0.01|max:1000000000',
            'currency_code' => 'required|string|size:3',
            'production_days' => 'nullable|integer|min:1|max:365',
            'note' => 'nullable|string|max:500',
            'days' => 'required|integer|min:1|max:60',
            'photo' => 'nullable|image|mimes:jpg,jpeg,png,webp|max:5120',
        ]);
        if (! MoneyConverter::isKnownCurrency($data['currency_code'])) {
            return response()->json(['errors' => ['currency_code' => ['Choose a currency from the list.']]], 422);
        }
        $this->requests->offer($id, $data, $request->file('photo'), $request->user()?->id);

        return $this->show($id);
    }

    public function withdraw(Request $request, int $id)
    {
        $this->requests->withdraw($id, (int) $request->validate(['quote_id' => 'required|integer'])['quote_id']);

        return $this->show($id);
    }

    public function close(Request $request, int $id)
    {
        $this->requests->close($id, $request->validate(['reason' => 'required|string|max:300'])['reason'], byStaff: true);

        return $this->show($id);
    }

    public function photo(int $id)
    {
        $photo = QuoteRequestPhoto::findOrFail($id);

        return QuoteRequests::file($photo->path, $photo->mime);
    }

    public function quotePhoto(int $id)
    {
        $quote = Quote::findOrFail($id);

        return QuoteRequests::file($quote->photo_path, $quote->photo_mime);
    }
}
