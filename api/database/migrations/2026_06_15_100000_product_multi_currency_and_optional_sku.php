<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('products', function (Blueprint $table) {
            $table->string('currency_code', 12)->default('TZS')->after('description');
            $table->string('original_price_currency', 12)->nullable()->after('currency_code');
        });

        if (Schema::hasColumn('products', 'price_tzs')) {
            DB::statement('UPDATE products SET currency_code = \'TZS\' WHERE currency_code IS NULL OR currency_code = \'\'');
            Schema::table('products', function (Blueprint $table) {
                $table->renameColumn('price_tzs', 'price');
            });
        }

        if (Schema::hasColumn('products', 'compare_at_price_tzs')) {
            DB::statement('UPDATE products SET original_price_currency = currency_code WHERE compare_at_price_tzs IS NOT NULL');
            Schema::table('products', function (Blueprint $table) {
                $table->renameColumn('compare_at_price_tzs', 'original_price');
            });
        }

        Schema::table('products', function (Blueprint $table) {
            $table->string('sku', 64)->nullable()->change();
        });

        // Drop unique index on sku if present (MySQL / SQLite differ).
        try {
            Schema::table('products', function (Blueprint $table) {
                $table->dropUnique(['sku']);
            });
        } catch (\Throwable) {
            // Index may already be absent in some environments.
        }
    }

    public function down(): void
    {
        if (Schema::hasColumn('products', 'price')) {
            Schema::table('products', function (Blueprint $table) {
                $table->renameColumn('price', 'price_tzs');
            });
        }

        if (Schema::hasColumn('products', 'original_price')) {
            Schema::table('products', function (Blueprint $table) {
                $table->renameColumn('original_price', 'compare_at_price_tzs');
            });
        }

        Schema::table('products', function (Blueprint $table) {
            $table->dropColumn(['currency_code', 'original_price_currency']);
            $table->string('sku', 64)->nullable(false)->change();
            $table->unique('sku');
        });
    }
};
