<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Who ships an order: Alladin, or the customer's own agent in China (then the delivery address is the agent's).
 * Shipping is priced after packing and paid apart from the goods. Every price offered is kept as its own row,
 * so shipping agents can offer prices here too once they have their own page.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->string('shipping_by', 16)->default('alladin');
            $table->string('agent_name', 191)->nullable();
            $table->string('agent_phone', 32)->nullable();
            $table->string('agent_mark', 64)->nullable();
        });
        Schema::create('order_shipping_quotes', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->constrained('orders')->cascadeOnDelete();
            $table->decimal('amount_tzs', 15, 2);
            $table->string('note', 300)->nullable();
            $table->date('valid_until');
            $table->string('status', 16)->default('offered');
            $table->foreignId('created_by_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('answered_at')->nullable();
            $table->timestamp('paid_at')->nullable();
            $table->timestamps();
            $table->index(['order_id', 'status']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('order_shipping_quotes');
        Schema::table('orders', fn (Blueprint $table) => $table->dropColumn(['shipping_by', 'agent_name', 'agent_phone', 'agent_mark']));
    }
};
