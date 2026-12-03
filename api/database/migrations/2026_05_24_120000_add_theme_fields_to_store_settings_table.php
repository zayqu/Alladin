<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('store_settings', function (Blueprint $table) {
            $table->string('primary_color', 16)->default('#eaae36')->after('logo_url');
            $table->string('secondary_color', 16)->default('#0a0a0a')->after('primary_color');
            $table->string('welcome_message')->nullable()->after('secondary_color');
        });
    }

    public function down(): void
    {
        Schema::table('store_settings', function (Blueprint $table) {
            $table->dropColumn(['primary_color', 'secondary_color', 'welcome_message']);
        });
    }
};
