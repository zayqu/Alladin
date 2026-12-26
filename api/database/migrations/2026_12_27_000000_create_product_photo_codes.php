<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** How each product photo looks, written as numbers by the admin's own browser. Used to search by photo. */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('product_photo_codes', function (Blueprint $table) {
            $table->foreignId('product_image_id')->primary()->constrained('product_images')->cascadeOnDelete();
            $table->text('code');
            $table->timestamp('updated_at')->nullable();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('product_photo_codes');
    }
};
