<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('products', function (Blueprint $table) {
            $table->id();
            $table->foreignId('category_id')->constrained('categories')->restrictOnDelete();
            $table->foreignId('brand_id')->nullable()->constrained('brands')->nullOnDelete();
            $table->string('name', 191);
            $table->string('slug', 191)->nullable()->unique();
            $table->string('sku', 64)->unique();
            $table->text('description')->nullable();
            /** Stored in TZS (smallest currency unit for pricing consistency). */
            $table->decimal('price_tzs', 15, 2);
            $table->decimal('compare_at_price_tzs', 15, 2)->nullable();
            $table->unsignedInteger('stock_quantity')->default(0);
            $table->string('status', 32)->default('draft');
            $table->unsignedInteger('sort_order')->default(0);
            $table->softDeletes();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('products');
    }
};
