<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Money that really moved for an order, as the bank shows it. Less than zero: money that went back.
        Schema::create('order_receipts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->constrained('orders')->cascadeOnDelete();
            $table->string('purpose', 16)->default('goods');
            $table->foreignId('shipping_quote_id')->nullable()->constrained('order_shipping_quotes')->nullOnDelete();
            $table->decimal('amount_tzs', 15, 2);
            $table->string('reference', 120);
            /** The reference without spaces and signs: one transfer counts once. Empty again when the line is taken back. */
            $table->string('reference_key', 120)->nullable()->unique();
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
    }
};
