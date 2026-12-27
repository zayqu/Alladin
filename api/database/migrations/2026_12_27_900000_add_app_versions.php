<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** The versions now in the app stores, typed in the admin after a store approves one. Empty: nobody is asked to update. */
return new class extends Migration
{
    private const COLUMNS = ['android_app_version', 'ios_app_version', 'app_minimum_version'];

    public function up(): void
    {
        Schema::table('store_settings', function (Blueprint $table) {
            foreach (self::COLUMNS as $column) {
                $table->string($column, 20)->nullable();
            }
        });
    }

    public function down(): void
    {
        Schema::table('store_settings', fn (Blueprint $table) => $table->dropColumn(self::COLUMNS));
    }
};
