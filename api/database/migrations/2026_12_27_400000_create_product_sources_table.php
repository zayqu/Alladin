<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /** Where a product was taken from, so staff know what to buy when a customer orders it. Never public. */
    public function up(): void
    {
        Schema::create('product_sources', function (Blueprint $table) {
            $table->id();
            $table->foreignId('product_id')->unique()->constrained('products')->cascadeOnDelete();
            $table->string('provider_code', 64);
            $table->string('external_id', 64);
            $table->string('sku', 64)->nullable();
            $table->string('option_name', 191)->nullable();
            /** Price of one piece at the provider on the day it was added. */
            $table->decimal('cost_usd', 12, 2)->nullable();
            $table->timestamps();
            $table->index(['provider_code', 'external_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('product_sources');
    }
};
