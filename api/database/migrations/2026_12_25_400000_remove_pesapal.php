<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /** Pesapal is no longer a payment option: its entry and saved keys go. Past orders keep their history. */
    public function up(): void
    {
        DB::table('payment_gateways')->where('provider_code', 'pesapal')->delete();
    }

    public function down(): void {}
};
