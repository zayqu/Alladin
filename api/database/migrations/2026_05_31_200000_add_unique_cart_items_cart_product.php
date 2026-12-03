<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Soft-deleted rows still occupy the (cart_id, product_id) pair — remove them first.
        DB::table('cart_items')->whereNotNull('deleted_at')->delete();

        $dupes = DB::table('cart_items')
            ->select('cart_id', 'product_id', DB::raw('SUM(quantity) as total_qty'), DB::raw('MIN(id) as keep_id'))
            ->groupBy('cart_id', 'product_id')
            ->havingRaw('COUNT(*) > 1')
            ->get();

        foreach ($dupes as $row) {
            DB::table('cart_items')
                ->where('cart_id', $row->cart_id)
                ->where('product_id', $row->product_id)
                ->where('id', '!=', $row->keep_id)
                ->delete();

            DB::table('cart_items')
                ->where('id', $row->keep_id)
                ->update(['quantity' => (int) $row->total_qty]);
        }

        Schema::table('cart_items', function (Blueprint $table) {
            $table->unique(['cart_id', 'product_id'], 'cart_items_cart_product_unique');
        });
    }

    public function down(): void
    {
        Schema::table('cart_items', function (Blueprint $table) {
            $table->dropUnique('cart_items_cart_product_unique');
        });
    }
};
