<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->timestamp('paid_at')->nullable()->index();
            $table->timestamp('refunded_at')->nullable()->index();
        });

        // Older orders: the day it was written down, or else the nearest thing we know.
        foreach (DB::table('orders')->whereIn('payment_status', ['paid', 'refunded'])->get(['id', 'payment_status', 'created_at', 'updated_at']) as $order) {
            $written = fn (string $value) => DB::table('order_activity_logs')->where('order_id', $order->id)->where('activity_type', 'payment_status')->where('new_value', $value)->max('created_at');
            DB::table('orders')->where('id', $order->id)->update([
                'paid_at' => $written('paid') ?? DB::table('payments')->where('order_id', $order->id)->whereIn('status', ['completed', 'refunded'])->min('created_at') ?? $order->created_at,
                'refunded_at' => $order->payment_status === 'refunded' ? ($written('refunded') ?? $order->updated_at) : null,
                'updated_at' => $order->updated_at,
            ]);
        }
    }

    public function down(): void {}
};
