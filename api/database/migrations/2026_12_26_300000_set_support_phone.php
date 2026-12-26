<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/** Replace the sample phone number, which customers never saw, by the real support number. A number set in the admin stays. */
return new class extends Migration
{
    public function up(): void
    {
        DB::table('store_settings')
            ->where(fn ($q) => $q->whereNull('phone')->orWhereIn('phone', ['', '+255 712 000 000']))
            ->update(['phone' => '+86 131 8746 1495']);
    }

    public function down(): void {}
};
