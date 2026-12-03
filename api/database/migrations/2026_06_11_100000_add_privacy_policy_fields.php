<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('store_settings', function (Blueprint $table) {
            $table->longText('privacy_policy')->nullable()->after('welcome_message');
            $table->unsignedInteger('privacy_policy_version')->default(0)->after('privacy_policy');
            $table->timestamp('privacy_policy_updated_at')->nullable()->after('privacy_policy_version');
        });

        Schema::table('users', function (Blueprint $table) {
            $table->unsignedInteger('privacy_policy_accepted_version')->default(0)->after('phone');
            $table->timestamp('privacy_policy_accepted_at')->nullable()->after('privacy_policy_accepted_version');
        });
    }

    public function down(): void
    {
        Schema::table('store_settings', function (Blueprint $table) {
            $table->dropColumn(['privacy_policy', 'privacy_policy_version', 'privacy_policy_updated_at']);
        });

        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn(['privacy_policy_accepted_version', 'privacy_policy_accepted_at']);
        });
    }
};
