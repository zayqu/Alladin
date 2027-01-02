<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // One transfer as it stands in the bank. It can pay more than one order, but never more than it is.
        Schema::create('bank_transfers', function (Blueprint $table) {
            $table->id();
            $table->string('direction', 3);
            $table->decimal('amount_tzs', 15, 2);
            $table->string('reference', 120);
            /** The reference without spaces and signs, so the same one typed in another way is found. */
            $table->string('reference_key', 120)->unique();
            $table->date('moved_on');
            $table->foreignId('recorded_by_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });

        // What of a transfer belongs to an order. Less than zero: money that went back.
        Schema::create('order_receipts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->constrained('orders')->cascadeOnDelete();
            $table->string('purpose', 16)->default('goods');
            $table->foreignId('shipping_quote_id')->nullable()->constrained('order_shipping_quotes')->nullOnDelete();
            $table->decimal('amount_tzs', 15, 2);
            /** Empty for a full refund, which has its own reference and no limit to check. */
            $table->foreignId('bank_transfer_id')->nullable()->constrained('bank_transfers')->restrictOnDelete();
            $table->string('reference', 120);
            $table->date('moved_on');
            $table->string('note', 300)->nullable();
            $table->foreignId('recorded_by_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('voided_at')->nullable();
            $table->foreignId('voided_by_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
            $table->index(['order_id', 'purpose']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('order_receipts');
        Schema::dropIfExists('bank_transfers');
    }
};
