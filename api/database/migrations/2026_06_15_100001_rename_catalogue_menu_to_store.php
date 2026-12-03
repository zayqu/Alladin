<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        DB::table('menus')
            ->where('code', 'catalogue')
            ->update(['name' => 'Store']);
    }

    public function down(): void
    {
        DB::table('menus')
            ->where('code', 'catalogue')
            ->update(['name' => 'Catalogue']);
    }
};
