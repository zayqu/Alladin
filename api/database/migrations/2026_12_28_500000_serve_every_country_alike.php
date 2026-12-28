<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/** The shop is for the whole world: no country is filled in or named unless someone chose it. */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('orders', fn (Blueprint $table) => $table->string('shipping_country', 128)->nullable()->default(null)->change());
        Schema::table('warehouses', fn (Blueprint $table) => $table->string('country', 128)->nullable()->default(null)->change());
        Schema::table('store_settings', fn (Blueprint $table) => $table->string('timezone', 64)->default('UTC')->change());

        DB::table('store_settings')->where('timezone', 'Africa/Dar_es_Salaam')->update(['timezone' => 'UTC']);
        DB::table('store_settings')->where('address', 'Dar es Salaam, Tanzania')->update(['address' => null]);
        foreach (DB::table('store_settings')->where('delivery_time', 'like', '% to Tanzania%')->get(['id', 'delivery_time']) as $row) {
            DB::table('store_settings')->where('id', $row->id)->update(['delivery_time' => str_replace(' to Tanzania', '', $row->delivery_time)]);
        }

        DB::table('shipping_locations')->where('description', 'Shipment in transit to Tanzania')->update(['description' => 'On the way to the customer’s country']);
        if (! DB::table('shipping_locations')->where('name', 'Customs on arrival')->exists()) {
            DB::table('shipping_locations')->where('name', 'Dar es Salaam customs / hub')->update(['name' => 'Customs on arrival', 'description' => 'Clearance in the customer’s country']);
        }
    }

    public function down(): void {}
};
