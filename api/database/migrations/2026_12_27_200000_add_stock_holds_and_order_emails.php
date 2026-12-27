<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Pieces are kept for an unpaid order until `reserved_until`, so the last ones cannot be promised twice.
 * `stock_taken` says how many pieces an order really took from the stock, so they are given back only once.
 * Every email about an order is written down, so one that fails is tried again and the admin can see it.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->timestamp('reserved_until')->nullable()->index();
            $table->boolean('stock_short')->default(false);
        });
        Schema::table('order_items', fn (Blueprint $table) => $table->unsignedInteger('stock_taken')->nullable());
        Schema::table('store_settings', fn (Blueprint $table) => $table->unsignedTinyInteger('stock_hold_days')->default(3));
        Schema::create('order_emails', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->constrained('orders')->cascadeOnDelete();
            $table->string('kind', 24);
            $table->unsignedBigInteger('ref')->default(0);
            $table->string('sent_to', 500)->nullable();
            $table->string('status', 16)->default('waiting');
            $table->unsignedTinyInteger('attempts')->default(0);
            $table->string('last_error', 300)->nullable();
            $table->timestamp('next_try_at')->nullable();
            $table->timestamp('sent_at')->nullable();
            $table->timestamps();
            $table->unique(['order_id', 'kind', 'ref']);
            $table->index(['status', 'next_try_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('order_emails');
        Schema::table('store_settings', fn (Blueprint $table) => $table->dropColumn('stock_hold_days'));
        Schema::table('order_items', fn (Blueprint $table) => $table->dropColumn('stock_taken'));
        Schema::table('orders', fn (Blueprint $table) => $table->dropColumn(['reserved_until', 'stock_short']));
    }
};
