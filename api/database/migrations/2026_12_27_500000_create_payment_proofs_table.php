<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /** What a customer sends after a bank transfer. It says nothing about the money: only staff can mark an order paid. */
    public function up(): void
    {
        Schema::create('payment_proofs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->constrained('orders')->cascadeOnDelete();
            $table->string('message', 1000)->nullable();
            /** On the private disk, never with a public address. */
            $table->string('file_path')->nullable();
            $table->string('mime', 64)->nullable();
            /** sent, confirmed, rejected, replaced */
            $table->string('status', 16)->default('sent')->index();
            $table->string('answer', 500)->nullable();
            $table->unsignedBigInteger('answered_by')->nullable();
            $table->timestamp('answered_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('payment_proofs');
    }
};
