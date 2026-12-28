<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('order_returns', function (Blueprint $table) {
            $table->foreignId('order_item_id')->nullable()->constrained('order_items')->nullOnDelete();
            $table->unsignedInteger('quantity')->nullable();
        });

        // Older reports keep their words. They get their line only when there can be no doubt which one it was.
        foreach (DB::table('order_returns')->whereNotNull('product_id')->get(['id', 'order_id', 'product_id', 'reason']) as $row) {
            $lines = DB::table('order_items')->where('order_id', $row->order_id)->where('product_id', $row->product_id)->pluck('id');
            DB::table('order_returns')->where('id', $row->id)->update([
                'order_item_id' => $lines->count() === 1 ? $lines[0] : null,
                'quantity' => preg_match('/, (\d+) of \d+ pieces:/', (string) $row->reason, $m) ? (int) $m[1] : null,
            ]);
        }
    }

    public function down(): void {}
};
