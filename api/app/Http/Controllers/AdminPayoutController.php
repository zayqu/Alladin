<?php

namespace App\Http\Controllers;

use App\Models\Currency;
use Carbon\Carbon;
use Exception;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\Rule;

class AdminPayoutController extends Controller
{
    private function uniqueReference(): string
    {
        for ($i = 0; $i < 12; $i++) {
            $ref = 'PAY-'.now()->format('Y').'-'.str_pad((string) random_int(1, 999999), 6, '0', STR_PAD_LEFT);
            $exists = DB::table('payouts')->where('reference', $ref)->exists();
            if (! $exists) {
                return $ref;
            }
        }

        return 'PAY-'.now()->format('YmdHis').'-'.random_int(1000, 9999);
    }

    private function amountToTzs(float $amount, ?string $currencyCode): float
    {
        $code = strtoupper($currencyCode ?: 'TZS');
        if ($code === 'TZS') {
            return round($amount, 2);
        }

        $cur = Currency::query()->whereNull('deleted_at')->where('code', $code)->first();
        if (! $cur) {
            throw new \InvalidArgumentException('Unknown currency code');
        }

        return round($amount * (float) $cur->rate_to_tzs, 2);
    }

    private function summaryForPeriod(?Carbon $start = null): array
    {
        $completedSum = DB::table('payouts')
            ->whereNull('deleted_at')
            ->where('status', 'completed')
            ->when($start, fn ($q) => $q->where('created_at', '>=', $start))
            ->sum('amount_tzs');

        $pendingSum = DB::table('payouts')
            ->whereNull('deleted_at')
            ->whereIn('status', ['pending', 'processing'])
            ->when($start, fn ($q) => $q->where('created_at', '>=', $start))
            ->sum('amount_tzs');

        $completedCount = (int) DB::table('payouts')
            ->whereNull('deleted_at')
            ->where('status', 'completed')
            ->when($start, fn ($q) => $q->where('created_at', '>=', $start))
            ->count();

        $pendingCount = (int) DB::table('payouts')
            ->whereNull('deleted_at')
            ->whereIn('status', ['pending', 'processing'])
            ->when($start, fn ($q) => $q->where('created_at', '>=', $start))
            ->count();

        $next = DB::table('payouts')
            ->whereNull('deleted_at')
            ->whereIn('status', ['pending', 'processing'])
            ->whereNotNull('scheduled_date')
            ->orderBy('scheduled_date')
            ->orderBy('id')
            ->first();

        return [
            'total_paid_out_tzs' => (float) $completedSum,
            'pending_total_tzs' => (float) $pendingSum,
            'completed_count' => $completedCount,
            'pending_count' => $pendingCount,
            'next_scheduled_date' => $next->scheduled_date ?? null,
            'next_pending_amount_tzs' => $next ? (float) $next->amount_tzs : null,
        ];
    }

    public function getPayouts(Request $request)
    {
        try {
            $query = DB::table('payouts')->whereNull('deleted_at')->orderByDesc('id');

            if ($request->filled('status')) {
                $query->where('status', $request->status);
            }
            if ($request->filled('payout_type')) {
                $query->where('payout_type', $request->payout_type);
            }
            if ($request->filled('search')) {
                $s = '%'.$request->search.'%';
                $query->where(function ($q) use ($s) {
                    $q->where('reference', 'like', $s)
                        ->orWhere('recipient_name', 'like', $s)
                        ->orWhere('recipient_email', 'like', $s)
                        ->orWhere('invoice_reference', 'like', $s);
                });
            }

            $monthStart = Carbon::now()->startOfMonth();
            $payouts = $query->paginate(min(max((int) $request->input('per_page', 50), 1), 200));

            return response()->json([
                'message' => 'Payouts fetched',
                'payouts' => $payouts,
                'summary' => [
                    'this_month' => $this->summaryForPeriod($monthStart),
                    'all_time' => $this->summaryForPeriod(null),
                ],
            ], 200);
        } catch (Exception $e) {
            Log::error('getPayouts: '.$e->getMessage());

            return response()->json(['error' => 'Error fetching payouts'], 500);
        }
    }

    public function getPayout(int $id)
    {
        try {
            $row = DB::table('payouts')->whereNull('deleted_at')->where('id', $id)->first();
            if (! $row) {
                return response()->json(['error' => 'Not found'], 404);
            }

            return response()->json([
                'message' => 'Payout fetched',
                'payout' => $row,
            ], 200);
        } catch (Exception $e) {
            Log::error('getPayout: '.$e->getMessage());

            return response()->json(['error' => 'Error fetching payout'], 500);
        }
    }

    public function addPayout(Request $request)
    {
        $data = $request->validate([
            'payout_type' => ['required', Rule::in(['vendor', 'staff', 'refund', 'commission', 'other'])],
            'recipient_name' => 'required|string|max:191',
            'recipient_email' => 'nullable|email|max:191',
            'invoice_reference' => 'nullable|string|max:191',
            'amount' => 'required|numeric|min:0.01',
            'currency_code' => 'nullable|string|max:8',
            'payout_method' => ['required', Rule::in(['bank_transfer', 'swift', 'paypal', 'mpesa', 'cash'])],
            'scheduled_date' => 'nullable|date',
            'status' => ['nullable', Rule::in(['pending', 'processing', 'completed', 'failed'])],
            'notes' => 'nullable|string|max:2000',
            'bank_meta' => 'nullable|array',
        ]);

        try {
            $amountTzs = $this->amountToTzs((float) $data['amount'], $data['currency_code'] ?? null);
        } catch (\InvalidArgumentException) {
            return response()->json(['error' => 'Invalid currency'], 422);
        }

        $bankMeta = null;
        if (! empty($data['bank_meta']) && is_array($data['bank_meta'])) {
            $bankMeta = json_encode(array_filter($data['bank_meta'], fn ($v) => $v !== null && $v !== ''));
        }

        $status = $data['status'] ?? 'pending';
        $paidAt = $status === 'completed' ? now() : null;

        try {
            $id = DB::table('payouts')->insertGetId([
                'reference' => $this->uniqueReference(),
                'payout_type' => $data['payout_type'],
                'recipient_name' => $data['recipient_name'],
                'recipient_email' => $data['recipient_email'] ?? null,
                'invoice_reference' => $data['invoice_reference'] ?? null,
                'amount_tzs' => $amountTzs,
                'payout_method' => $data['payout_method'],
                'scheduled_date' => $data['scheduled_date'] ?? null,
                'status' => $status,
                'notes' => $data['notes'] ?? null,
                'bank_meta' => $bankMeta,
                'paid_at' => $paidAt,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        } catch (Exception $e) {
            Log::error('addPayout: '.$e->getMessage());

            return response()->json(['error' => 'Error creating payout'], 500);
        }

        return response()->json([
            'message' => 'Payout created',
            'id' => $id,
        ], 201);
    }

    public function updatePayout(Request $request, int $id)
    {
        $row = DB::table('payouts')->whereNull('deleted_at')->where('id', $id)->first();
        if (! $row) {
            return response()->json(['error' => 'Not found'], 404);
        }

        $data = $request->validate([
            'payout_type' => ['sometimes', Rule::in(['vendor', 'staff', 'refund', 'commission', 'other'])],
            'recipient_name' => 'sometimes|string|max:191',
            'recipient_email' => 'nullable|email|max:191',
            'invoice_reference' => 'nullable|string|max:191',
            'amount' => 'sometimes|numeric|min:0.01',
            'currency_code' => 'nullable|string|max:8',
            'payout_method' => ['sometimes', Rule::in(['bank_transfer', 'swift', 'paypal', 'mpesa', 'cash'])],
            'scheduled_date' => 'nullable|date',
            'status' => ['sometimes', Rule::in(['pending', 'processing', 'completed', 'failed'])],
            'notes' => 'nullable|string|max:2000',
            'bank_meta' => 'nullable|array',
        ]);

        $patch = [];

        foreach (['payout_type', 'recipient_name', 'recipient_email', 'invoice_reference', 'payout_method', 'scheduled_date', 'status', 'notes'] as $f) {
            if (array_key_exists($f, $data)) {
                $patch[$f] = $data[$f];
            }
        }

        if (array_key_exists('amount', $data)) {
            try {
                $patch['amount_tzs'] = $this->amountToTzs((float) $data['amount'], $data['currency_code'] ?? 'TZS');
            } catch (\InvalidArgumentException) {
                return response()->json(['error' => 'Invalid currency'], 422);
            }
        }

        if (array_key_exists('bank_meta', $data)) {
            $patch['bank_meta'] = null;
            if (! empty($data['bank_meta']) && is_array($data['bank_meta'])) {
                $patch['bank_meta'] = json_encode(array_filter($data['bank_meta'], fn ($v) => $v !== null && $v !== ''));
            }
        }

        if (array_key_exists('status', $patch)) {
            if ($patch['status'] === 'completed' && empty($row->paid_at)) {
                $patch['paid_at'] = now();
            }
            if ($patch['status'] !== 'completed') {
                $patch['paid_at'] = null;
            }
        }

        if ($patch !== []) {
            try {
                $patch['updated_at'] = now();
                DB::table('payouts')->where('id', $id)->update($patch);
            } catch (Exception $e) {
                Log::error('updatePayout: '.$e->getMessage());

                return response()->json(['error' => 'Error updating payout'], 500);
            }
        }

        return response()->json(['message' => 'Payout updated'], 200);
    }

    public function deletePayout(int $id)
    {
        try {
            $updated = DB::table('payouts')
                ->whereNull('deleted_at')
                ->where('id', $id)
                ->update(['deleted_at' => now(), 'updated_at' => now()]);

            if (! $updated) {
                return response()->json(['error' => 'Not found'], 404);
            }

            return response()->json(['message' => 'Payout deleted'], 200);
        } catch (Exception $e) {
            Log::error('deletePayout: '.$e->getMessage());

            return response()->json(['error' => 'Error deleting payout'], 500);
        }
    }
}
