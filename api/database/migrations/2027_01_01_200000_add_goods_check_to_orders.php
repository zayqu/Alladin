<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Goods that were made or bought for one customer: when a person counted and looked at them.
        Schema::table('orders', function (Blueprint $table) {
            $table->timestamp('goods_checked_at')->nullable();
            $table->unsignedBigInteger('goods_checked_by_user_id')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('orders', fn (Blueprint $table) => $table->dropColumn(['goods_checked_at', 'goods_checked_by_user_id']));
    }
};
