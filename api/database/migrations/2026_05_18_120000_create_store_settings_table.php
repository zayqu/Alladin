<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('store_settings', function (Blueprint $table) {
            $table->id();
            $table->string('store_name')->nullable();
            $table->string('tagline')->nullable();
            $table->text('description')->nullable();
            $table->string('email')->nullable();
            $table->string('phone')->nullable();
            $table->string('address')->nullable();
            $table->string('language', 16)->default('en');
            $table->string('timezone', 64)->default('Africa/Dar_es_Salaam');
            $table->string('date_format', 32)->default('DD MMM YYYY');
            $table->string('weight_unit', 8)->default('g');
            $table->string('dimension_unit', 8)->default('cm');
            $table->boolean('maintenance_mode')->default(false);
            $table->boolean('guest_checkout')->default(true);
            $table->boolean('show_out_of_stock')->default(true);
            $table->string('logo_url')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('store_settings');
    }
};
