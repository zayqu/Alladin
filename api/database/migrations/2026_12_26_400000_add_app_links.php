<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/** Store links for the app, shown in the shop footer and changed in the admin. An empty link is not shown. */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('store_settings', function (Blueprint $table) {
            $table->string('android_app_url', 500)->nullable();
            $table->string('ios_app_url', 500)->nullable();
        });
        DB::table('store_settings')->update(['android_app_url' => 'https://play.google.com/store/apps/details?id=com.alladinevents.app']);
    }

    public function down(): void
    {
        Schema::table('store_settings', fn (Blueprint $table) => $table->dropColumn(['android_app_url', 'ios_app_url']));
    }
};
