<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /** The result of the last real "Test connection", so the page never claims more than was seen. */
    public function up(): void
    {
        Schema::table('sourcing_providers', function (Blueprint $table) {
            $table->timestamp('checked_at')->nullable();
            $table->boolean('check_ok')->nullable();
            $table->string('check_message', 500)->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('sourcing_providers', fn (Blueprint $table) => $table->dropColumn(['checked_at', 'check_ok', 'check_message']));
    }
};
