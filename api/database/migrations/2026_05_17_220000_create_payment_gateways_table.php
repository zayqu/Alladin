<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('payment_gateways', function (Blueprint $table) {
            $table->id();
            /** Matches checkout / payments.provider when integrated (e.g. selcom, cash_on_delivery). */
            $table->string('provider_code', 64)->unique();
            $table->string('display_name', 191);
            $table->string('description')->nullable();
            /** Human-readable fee text shown in admin only (not enforced). */
            $table->string('fee_note', 191)->nullable();
            $table->string('mode', 16)->default('live');
            $table->string('currency_code', 8)->default('TZS');
            $table->boolean('is_active')->default(true);
            $table->boolean('capture_immediately')->default(true);
            $table->unsignedInteger('sort_order')->default(0);
            $table->softDeletes();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('payment_gateways');
    }
};
