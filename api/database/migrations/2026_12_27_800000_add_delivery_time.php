<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/** How long delivery takes, in the owner's words (27 December 2026). Changed in Admin > General Settings; empty shows nothing. */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('store_settings', fn (Blueprint $table) => $table->string('delivery_time', 120)->nullable());
        DB::table('store_settings')->update(['delivery_time' => '30 to 35 days to Tanzania after payment, or 7 days by express']);
    }

    public function down(): void
    {
        Schema::table('store_settings', fn (Blueprint $table) => $table->dropColumn('delivery_time'));
    }
};
