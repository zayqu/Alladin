<?php

namespace App\Support;

use Illuminate\Support\Facades\DB;

/**
 * Roles that may sign into the admin SPA and hit /api/v1/admin/* routes (not storefront customers).
 */
final class PanelRoles
{
    public const ADMINISTRATOR = 'admin';

    /** Signs in at the same door as the staff, but only to the pages for shipping agents. */
    public const AGENT = 'agent';

    public const NAMES = ['admin', 'manager', 'staff'];

    /** @return list<string> */
    public static function administratorEmails(): array
    {
        return DB::table('users as u')->join('roles as r', 'r.id', '=', 'u.role_id')->whereNull('u.deleted_at')
            ->where('r.name', self::ADMINISTRATOR)->whereNotNull('u.email')->pluck('u.email')->all();
    }

    public static function isAdministrator(?int $userId): bool
    {
        return DB::table('users as u')->join('roles as r', 'r.id', '=', 'u.role_id')
            ->where('u.id', $userId)->whereNull('u.deleted_at')->where('r.name', self::ADMINISTRATOR)->exists();
    }
}
