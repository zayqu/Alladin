<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * A list of candidate sourcing platforms (1688, CJdropshipping, Alibaba.com, AliExpress,
     * GullTrans, or any other the admin wants to track), modelled on payment_gateways: saved
     * here for reference and kept switched off until a real integration is built and approved.
     * Deliberately a separate table from "Suppliers" in Inventory, which is the purchase-order
     * vendor list — this one is sourcing *platforms*, not individual vendors.
     */
    public function up(): void
    {
        Schema::create('sourcing_providers', function (Blueprint $table) {
            $table->id();
            $table->string('provider_code', 64)->unique();
            $table->string('display_name', 191);
            $table->string('description')->nullable();
            /** Notes for staff — how to use this provider, account details, anything not secret. */
            $table->text('instructions')->nullable();
            /** Provider keys, encrypted by the app — unused until a real integration exists. */
            $table->text('credentials')->nullable();
            $table->boolean('is_active')->default(false);
            $table->unsignedInteger('sort_order')->default(0);
            $table->softDeletes();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('sourcing_providers');
    }
};
