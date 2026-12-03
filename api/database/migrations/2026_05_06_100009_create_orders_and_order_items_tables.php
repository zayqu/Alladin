<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('orders', function (Blueprint $table) {
            $table->id();
            $table->string('order_number', 32)->unique();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();

            $table->string('guest_email')->nullable();
            $table->string('guest_phone', 32)->nullable();

            $table->string('customer_name', 191);
            $table->string('customer_phone', 32);
            $table->string('customer_email')->nullable();

            $table->text('shipping_address_line1');
            $table->string('shipping_city', 128);
            $table->string('shipping_region', 128)->nullable();
            $table->string('shipping_country', 128)->default('Tanzania');
            $table->text('shipping_notes')->nullable();

            $table->string('payment_method', 32);
            $table->string('payment_status', 32)->default('pending');
            $table->string('order_status', 32)->default('pending_payment');

            $table->foreignId('currency_id')->nullable()->constrained('currencies')->nullOnDelete();
            $table->foreignId('current_shipping_location_id')->nullable()->constrained('shipping_locations')->nullOnDelete();

            $table->decimal('subtotal_tzs', 15, 2);
            $table->decimal('shipping_fee_tzs', 15, 2)->default(0);
            $table->decimal('total_tzs', 15, 2);

            $table->softDeletes();
            $table->timestamps();
        });

        Schema::create('order_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->constrained('orders')->cascadeOnDelete();
            $table->foreignId('product_id')->constrained('products')->restrictOnDelete();
            $table->string('product_name', 191);
            $table->string('sku', 64);
            $table->unsignedInteger('quantity');
            $table->decimal('unit_price_tzs', 15, 2);
            $table->decimal('line_total_tzs', 15, 2);
            $table->softDeletes();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('order_items');
        Schema::dropIfExists('orders');
    }
};
