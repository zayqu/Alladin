<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('currencies', function (Blueprint $table) {
            $table->boolean('auto_rate')->default(true);
            $table->date('rate_date')->nullable();
        });

        // Bank of Tanzania mean rates of 25 Dec 2026; refreshed daily from here on.
        foreach ([['EUR', 'Euro', '€', 2978.7847], ['GBP', 'British Pound', '£', 3559.855]] as $i => [$code, $name, $symbol, $rate]) {
            if (DB::table('currencies')->exists() && ! DB::table('currencies')->where('code', $code)->exists()) {
                DB::table('currencies')->insert([
                    'code' => $code, 'name' => $name, 'symbol' => $symbol, 'decimal_places' => 2, 'rate_to_tzs' => $rate,
                    'is_active' => true, 'is_default' => false, 'sort_order' => 10 + $i, 'created_at' => now(), 'updated_at' => now(),
                ]);
            }
        }
    }

    public function down(): void
    {
        Schema::table('currencies', fn (Blueprint $table) => $table->dropColumn(['auto_rate', 'rate_date']));
    }
};
