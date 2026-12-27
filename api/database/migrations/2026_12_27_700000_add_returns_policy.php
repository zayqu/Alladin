<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** The owner writes it in Admin > General Settings. While it is empty, the shop and the app do not mention it. */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('store_settings', function (Blueprint $table) {
            $table->longText('returns_policy')->nullable();
            $table->timestamp('returns_policy_updated_at')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('store_settings', fn (Blueprint $table) => $table->dropColumn(['returns_policy', 'returns_policy_updated_at']));
    }
};
