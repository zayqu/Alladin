<?php

namespace App\Support;

/**
 * Roles that may sign into the admin SPA and hit /api/v1/admin/* routes (not storefront customers).
 */
final class PanelRoles
{
    public const NAMES = ['admin', 'manager', 'staff'];
}
