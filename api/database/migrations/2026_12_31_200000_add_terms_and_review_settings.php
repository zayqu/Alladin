<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /** Terms of service, written by the owner like the returns page, and when customers are asked for a review. */
    public function up(): void
    {
        Schema::table('store_settings', function (Blueprint $table) {
            $table->longText('terms_of_service')->nullable();
            $table->timestamp('terms_updated_at')->nullable();
            /** Days after "delivered"; 0 asks nobody. */
            $table->unsignedSmallInteger('review_ask_days')->default(3);
            $table->string('google_review_url', 500)->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('store_settings', function (Blueprint $table) {
            $table->dropColumn(['terms_of_service', 'terms_updated_at', 'review_ask_days', 'google_review_url']);
        });
    }
};
