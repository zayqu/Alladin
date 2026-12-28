<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/** When the goods left us. It stays when the order is cancelled or refunded later, so they never return to the stock by themselves. */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('orders', fn (Blueprint $table) => $table->timestamp('dispatched_at')->nullable()->after('stock_short'));

        $left = DB::table('order_activity_logs')->where('activity_type', 'order_status')->whereIn('new_value', ['shipped', 'delivered'])
            ->groupBy('order_id')->selectRaw('order_id, MIN(created_at) as at')->pluck('at', 'order_id');
        // An order that was set back to an earlier step never really left.
        DB::table('orders')->whereIn('id', $left->keys())->whereIn('order_status', ['shipped', 'delivered', 'cancelled', 'refunded'])->pluck('id')
            ->each(fn ($id) => DB::table('orders')->where('id', $id)->update(['dispatched_at' => $left[$id]]));
        DB::table('orders')->whereNull('dispatched_at')->whereIn('order_status', ['shipped', 'delivered'])->update(['dispatched_at' => DB::raw('updated_at')]);
    }

    public function down(): void
    {
        Schema::table('orders', fn (Blueprint $table) => $table->dropColumn('dispatched_at'));
    }
};
