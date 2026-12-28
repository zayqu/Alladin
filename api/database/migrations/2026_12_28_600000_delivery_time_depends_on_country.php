<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/** The owner, 28 Dec 2026: the days are not the same everywhere. A text he wrote himself stays. */
return new class extends Migration
{
    public function up(): void
    {
        DB::table('store_settings')
            ->where('delivery_time', '30 to 35 days after payment, or 7 days by express')
            ->update(['delivery_time' => '30 to 35 days after payment, or 7 days by express, depending on your country']);
    }

    public function down(): void {}
};
