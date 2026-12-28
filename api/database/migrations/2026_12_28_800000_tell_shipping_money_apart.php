<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('order_shipping_quotes', function (Blueprint $table) {
            // Every price has its own reference, so old money is never taken for a newer price.
            $table->string('reference', 64)->nullable();
            // What the person who looked in the bank account found there.
            $table->decimal('received_tzs', 15, 2)->nullable();
            $table->string('bank_reference', 120)->nullable();
            $table->foreignId('paid_by_user_id')->nullable()->constrained('users')->nullOnDelete();
            // When the goods are refunded: "returned" or "kept", and why it was kept.
            $table->string('refund', 16)->nullable();
            $table->string('refund_note', 300)->nullable();
        });

        // Customers already know these prices by the old reference.
        foreach (DB::table('order_shipping_quotes as q')->join('orders as o', 'o.id', '=', 'q.order_id')->get(['q.id', 'o.order_number', 'o.order_status', 'o.payment_status', 'q.status', 'q.amount_tzs']) as $row) {
            $ended = in_array($row->order_status, ['cancelled', 'refunded'], true) || $row->payment_status === 'refunded';
            DB::table('order_shipping_quotes')->where('id', $row->id)->update([
                'reference' => $row->order_number.'-S',
                'received_tzs' => $row->status === 'paid' ? $row->amount_tzs : null,
                'status' => $ended && in_array($row->status, ['offered', 'accepted'], true) ? 'withdrawn' : $row->status,
            ]);
        }
    }

    public function down(): void {}
};
