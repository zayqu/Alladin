<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * Adds the Sourcing menu on its own, so nobody has to re-run AdminPermissionSeeder on a live
 * site. Existing rights are never touched: whoever can already work with payment gateways
 * (the closest match, both hold supplier/provider keys) gets the same actions here.
 */
return new class extends Migration
{
    public function up(): void
    {
        // A fresh install has no menus yet; the seeder creates them all there.
        if (! DB::table('menus')->exists()) {
            return;
        }

        $now = now();
        $stamps = ['created_at' => $now, 'updated_at' => $now];

        DB::table('menus')->insertOrIgnore([
            'code' => 'sourcing', 'name' => 'Sourcing', 'icon' => 'GlobeAsiaAustraliaIcon',
            'path' => null, 'sort_order' => 75, 'is_active' => true,
        ] + $stamps);
        $menuId = DB::table('menus')->where('code', 'sourcing')->value('id');

        DB::table('submenus')->insertOrIgnore([
            'menu_id' => $menuId, 'code' => 'src-providers', 'name' => 'Providers', 'icon' => 'ShoppingBagIcon',
            'path' => '/sourcing/providers', 'sort_order' => 10, 'is_active' => true,
        ] + $stamps);
        $submenuId = DB::table('submenus')->where('code', 'src-providers')->value('id');

        $rows = DB::table('user_rights as ur')
            ->join('submenus as s', 's.id', '=', 'ur.submenu_id')
            ->where('s.code', 'pay-gateways')
            ->get(['ur.user_id', 'ur.action_id'])
            ->map(fn ($r) => [
                'user_id' => $r->user_id, 'menu_id' => $menuId, 'submenu_id' => $submenuId, 'action_id' => $r->action_id,
            ] + $stamps)
            ->all();

        DB::table('user_rights')->insertOrIgnore($rows);
    }

    public function down(): void
    {
        // user_rights and submenus go with it (cascade on delete).
        DB::table('menus')->where('code', 'sourcing')->delete();
    }
};
