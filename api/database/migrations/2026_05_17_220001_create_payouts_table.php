<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('payouts', function (Blueprint $table) {
            $table->id();
            $table->string('reference', 48)->unique();
            $table->string('payout_type', 32);
            $table->string('recipient_name', 191);
            $table->string('recipient_email')->nullable();
            $table->string('invoice_reference')->nullable();
            /** Stored in TZS for consistency with orders/products. */
            $table->decimal('amount_tzs', 15, 2);
            $table->string('payout_method', 32);
            $table->date('scheduled_date')->nullable();
            $table->string('status', 32)->default('pending');
            $table->text('notes')->nullable();
            $table->json('bank_meta')->nullable();
            $table->timestamp('paid_at')->nullable();
            $table->softDeletes();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('payouts');
    }
};
