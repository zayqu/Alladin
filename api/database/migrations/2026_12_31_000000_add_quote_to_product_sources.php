<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /** The shipping price staff looked at when the product was added: for how many pieces, to which country, which way. */
    public function up(): void
    {
        Schema::table('product_sources', function (Blueprint $table) {
            $table->unsignedInteger('quote_quantity')->nullable();
            $table->string('quote_country', 2)->nullable();
            $table->string('quote_route', 191)->nullable();
            $table->decimal('quote_usd', 12, 2)->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('product_sources', function (Blueprint $table) {
            $table->dropColumn(['quote_quantity', 'quote_country', 'quote_route', 'quote_usd']);
        });
    }
};
