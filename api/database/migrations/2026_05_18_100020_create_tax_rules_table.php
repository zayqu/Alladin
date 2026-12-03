<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('tax_rules', function (Blueprint $table) {
            $table->id();
            $table->string('name', 191);
            $table->string('region_label', 191)->nullable();
            $table->string('country_code', 8)->nullable();
            $table->decimal('rate_percent', 8, 4);
            /** standard | reduced | zero */
            $table->string('tax_class', 24)->default('standard');
            /** shipping | billing | store */
            $table->string('based_on', 24)->default('shipping');
            $table->unsignedInteger('priority')->default(1);
            $table->boolean('is_active')->default(true);
            $table->softDeletes();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('tax_rules');
    }
};
