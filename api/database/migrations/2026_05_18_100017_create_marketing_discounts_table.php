<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('marketing_discounts', function (Blueprint $table) {
            $table->id();
            $table->string('name', 191);
            $table->string('slug', 191)->unique();
            /** percentage | fixed_amount */
            $table->string('type', 24)->default('percentage');
            $table->decimal('value', 12, 4);
            $table->decimal('minimum_order_tzs', 15, 2)->default(0);
            $table->decimal('maximum_discount_tzs', 15, 2)->nullable();
            /** all | category | product */
            $table->string('applies_to', 24)->default('all');
            $table->foreignId('category_id')->nullable()->constrained('categories')->nullOnDelete();
            $table->foreignId('product_id')->nullable()->constrained('products')->nullOnDelete();
            $table->boolean('is_active')->default(true);
            $table->timestamp('starts_at')->nullable();
            $table->timestamp('ends_at')->nullable();
            $table->unsignedInteger('priority')->default(0);
            $table->softDeletes();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('marketing_discounts');
    }
};
