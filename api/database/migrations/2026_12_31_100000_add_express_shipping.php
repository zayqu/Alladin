<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /** Express gets its own time in the settings, and the customer's choice is kept with the order. */
    public function up(): void
    {
        Schema::table('store_settings', fn (Blueprint $table) => $table->string('express_time', 120)->nullable());
        Schema::table('orders', fn (Blueprint $table) => $table->string('shipping_speed', 16)->nullable());

        // "30 to 35 days, or 7 days by express, depending on ..." becomes two settings.
        foreach (DB::table('store_settings')->whereNotNull('delivery_time')->get(['id', 'delivery_time']) as $row) {
            if (preg_match('/^(.+?), or (.+?) by express(.*)$/u', $row->delivery_time, $part)) {
                DB::table('store_settings')->where('id', $row->id)->update(['delivery_time' => $part[1].$part[3], 'express_time' => $part[2]]);
            }
        }
    }

    public function down(): void
    {
        Schema::table('store_settings', fn (Blueprint $table) => $table->dropColumn('express_time'));
        Schema::table('orders', fn (Blueprint $table) => $table->dropColumn('shipping_speed'));
    }
};
