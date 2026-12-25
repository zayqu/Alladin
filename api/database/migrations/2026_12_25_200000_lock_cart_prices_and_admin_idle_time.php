<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('cart_items', function (Blueprint $table) {
            $table->decimal('locked_price_tzs', 15, 2)->nullable();
            $table->string('locked_basis', 40)->nullable();
            $table->timestamp('locked_at')->nullable();
        });
        Schema::table('store_settings', function (Blueprint $table) {
            $table->unsignedSmallInteger('price_lock_days')->default(7);
            $table->unsignedSmallInteger('admin_idle_minutes')->default(120);
        });
    }

    public function down(): void
    {
        Schema::table('cart_items', fn (Blueprint $table) => $table->dropColumn(['locked_price_tzs', 'locked_basis', 'locked_at']));
        Schema::table('store_settings', fn (Blueprint $table) => $table->dropColumn(['price_lock_days', 'admin_idle_minutes']));
    }
};
