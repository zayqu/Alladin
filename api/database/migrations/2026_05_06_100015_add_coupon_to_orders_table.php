<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->foreignId('coupon_id')->nullable()->after('currency_id')->constrained('coupons')->nullOnDelete();
            $table->decimal('discount_tzs', 15, 2)->default(0)->after('shipping_fee_tzs');
            $table->string('coupon_code', 64)->nullable()->after('discount_tzs');
        });
    }

    public function down(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->dropForeign(['coupon_id']);
            $table->dropColumn(['coupon_id', 'discount_tzs', 'coupon_code']);
        });
    }
};
