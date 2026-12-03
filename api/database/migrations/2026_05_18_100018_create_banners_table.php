<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('banners', function (Blueprint $table) {
            $table->id();
            $table->string('title', 191);
            $table->string('subtitle')->nullable();
            $table->string('image_url', 2048);
            $table->string('link_url', 2048)->nullable();
            $table->string('button_label', 64)->nullable();
            /** Slot key for storefront / admin (e.g. home_hero, category_top). */
            $table->string('placement', 64)->default('home_hero');
            $table->unsignedInteger('sort_order')->default(0);
            $table->boolean('is_active')->default(true);
            $table->timestamp('starts_at')->nullable();
            $table->timestamp('ends_at')->nullable();
            $table->softDeletes();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('banners');
    }
};
