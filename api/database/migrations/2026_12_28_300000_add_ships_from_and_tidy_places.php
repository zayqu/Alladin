<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/** Where orders leave from, for the route on the order page. "Delivered" is a step of the order and no longer a place on the way. */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('store_settings', fn (Blueprint $table) => $table->string('ships_from', 120)->nullable());
        DB::table('store_settings')->update(['ships_from' => 'Guangzhou, China']);
        DB::table('shipping_locations')->where('name', 'Delivered')->where('description', 'Received by customer')->update(['is_active' => false]);
    }

    public function down(): void
    {
        Schema::table('store_settings', fn (Blueprint $table) => $table->dropColumn('ships_from'));
        DB::table('shipping_locations')->where('name', 'Delivered')->where('description', 'Received by customer')->update(['is_active' => true]);
    }
};
