<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('customer_groups', function (Blueprint $table) {
            $table->decimal('minimum_order_tzs', 15, 2)->nullable()->after('default_discount_percent');
            $table->boolean('tax_exempt')->default(false)->after('minimum_order_tzs');
            $table->boolean('free_shipping')->default(false)->after('tax_exempt');
        });

        Schema::table('product_attributes', function (Blueprint $table) {
            $table->string('input_type', 24)->default('text')->after('slug');
        });
    }

    public function down(): void
    {
        Schema::table('product_attributes', function (Blueprint $table) {
            $table->dropColumn('input_type');
        });

        Schema::table('customer_groups', function (Blueprint $table) {
            $table->dropColumn(['minimum_order_tzs', 'tax_exempt', 'free_shipping']);
        });
    }
};
