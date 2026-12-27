<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** What happened, for the customer: one list in the shop and the app, and the phones that want to hear it. */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('customer_notices', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            /** order, shipping_price, proof_rejected, quote, request_closed */
            $table->string('kind', 24);
            /** Names the event, so telling it twice writes it once. */
            $table->string('event', 80);
            $table->foreignId('order_id')->nullable()->constrained('orders')->cascadeOnDelete();
            $table->foreignId('quote_request_id')->nullable()->constrained('quote_requests')->cascadeOnDelete();
            /** The quote or the shipping price it is about. */
            $table->unsignedBigInteger('ref')->nullable();
            $table->string('title', 191);
            $table->string('body', 300)->nullable();
            $table->timestamps();
            $table->unique(['user_id', 'event']);
        });
        Schema::create('push_devices', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->string('token', 191)->unique();
            $table->string('platform', 16);
            $table->timestamps();
        });
        Schema::table('users', function (Blueprint $table) {
            /** Everything up to this notice was seen. */
            $table->unsignedBigInteger('notices_read_id')->default(0);
            $table->boolean('email_order_news')->default(true);
            $table->boolean('email_messages')->default(true);
        });
    }

    public function down(): void
    {
        Schema::table('users', fn (Blueprint $table) => $table->dropColumn(['notices_read_id', 'email_order_news', 'email_messages']));
        Schema::dropIfExists('push_devices');
        Schema::dropIfExists('customer_notices');
    }
};
