<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // With these a backup can be locked. Opening it needs the owner's password, which is never kept.
        Schema::table('store_settings', function (Blueprint $table) {
            $table->text('backup_lock')->nullable();
            $table->text('backup_key')->nullable();
        });
    }

    public function down(): void {}
};
