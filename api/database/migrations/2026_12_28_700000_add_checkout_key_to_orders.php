<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            // One decision to buy: sent again after a lost answer, it finds the same order.
            $table->char('checkout_key', 64)->nullable();
            $table->unique(['user_id', 'checkout_key']);
        });
    }

    public function down(): void {}
};
