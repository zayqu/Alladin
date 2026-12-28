<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // With these a backup can be locked, not opened. The password itself is never kept.
        Schema::table('store_settings', function (Blueprint $table) {
            $table->char('backup_lock', 64)->nullable();
            $table->char('backup_salt', 32)->nullable();
        });
    }

    public function down(): void {}
};
