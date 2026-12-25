<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('currencies', function (Blueprint $table) {
            $table->decimal('feed_rate', 22, 10)->nullable()->comment('Units for 1 USD, as last accepted from the feed');
            $table->decimal('held_rate', 22, 10)->nullable();
            $table->timestamp('held_at')->nullable();
            $table->decimal('rate_to_tzs', 20, 8)->default(1)->change();
        });
        Schema::table('store_settings', function (Blueprint $table) {
            $table->decimal('shilling_buffer_percent', 5, 2)->default(1);
            $table->decimal('rate_jump_percent', 5, 2)->default(3);
        });
    }

    public function down(): void
    {
        Schema::table('currencies', fn (Blueprint $table) => $table->dropColumn(['feed_rate', 'held_rate', 'held_at']));
        Schema::table('store_settings', fn (Blueprint $table) => $table->dropColumn(['shilling_buffer_percent', 'rate_jump_percent']));
    }
};
