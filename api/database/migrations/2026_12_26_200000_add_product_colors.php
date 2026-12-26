<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/** A product's colours are the colour names on its photos; carts and orders remember the one chosen. */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('product_images', fn (Blueprint $table) => $table->string('color', 40)->nullable());
        Schema::table('order_items', fn (Blueprint $table) => $table->string('color', 40)->nullable());
        Schema::table('cart_items', function (Blueprint $table) {
            // Empty rather than null, so the unique rule also covers products without colours.
            $table->string('color', 40)->default('');
            // Added before the old one goes: the cart_id foreign key always needs an index.
            $table->unique(['cart_id', 'product_id', 'color'], 'cart_items_cart_product_color_unique');
        });
        Schema::table('cart_items', fn (Blueprint $table) => $table->dropUnique('cart_items_cart_product_unique'));
    }

    public function down(): void
    {
        // The old rule allows one line per product.
        $keep = DB::table('cart_items')->groupBy('cart_id', 'product_id')->selectRaw('MIN(id) as id')->pluck('id');
        DB::table('cart_items')->whereNotIn('id', $keep)->delete();

        Schema::table('cart_items', fn (Blueprint $table) => $table->unique(['cart_id', 'product_id'], 'cart_items_cart_product_unique'));
        Schema::table('cart_items', function (Blueprint $table) {
            $table->dropUnique('cart_items_cart_product_color_unique');
            $table->dropColumn('color');
        });
        Schema::table('order_items', fn (Blueprint $table) => $table->dropColumn('color'));
        Schema::table('product_images', fn (Blueprint $table) => $table->dropColumn('color'));
    }
};
