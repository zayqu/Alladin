<?php

namespace Database\Seeders;

use App\Services\AdminPermissionService;
use Illuminate\Database\Seeder;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

/**
 * Seeds menus, submenus, actions and default user_rights for panel users.
 */
class AdminPermissionSeeder extends Seeder
{
    public function run(): void
    {
        $now = now();

        foreach ([
            ['code' => 'view', 'name' => 'View', 'sort_order' => 10],
            ['code' => 'add', 'name' => 'Add', 'sort_order' => 20],
            ['code' => 'edit', 'name' => 'Edit', 'sort_order' => 30],
            ['code' => 'delete', 'name' => 'Delete', 'sort_order' => 40],
        ] as $action) {
            DB::table('actions')->updateOrInsert(
                ['code' => $action['code']],
                array_merge($action, ['created_at' => $now, 'updated_at' => $now])
            );
        }

        $actionIds = DB::table('actions')->pluck('id', 'code');

        $menuTree = [
            [
                'code' => 'dashboard',
                'name' => 'Dashboard',
                'icon' => 'HomeIcon',
                'path' => '/dashboard',
                'sort_order' => 10,
                'submenus' => [],
            ],
            [
                'code' => 'catalogue',
                'name' => 'Store',
                'icon' => 'TagIcon',
                'path' => null,
                'sort_order' => 20,
                'submenus' => [
                    ['code' => 'cat-categories', 'name' => 'Categories', 'icon' => 'Squares2X2Icon', 'path' => '/catalogue/categories', 'sort_order' => 10],
                    ['code' => 'cat-brands', 'name' => 'Brands', 'icon' => 'StarIcon', 'path' => '/catalogue/brands', 'sort_order' => 20],
                    ['code' => 'cat-products', 'name' => 'Products', 'icon' => 'ArchiveBoxIcon', 'path' => '/catalogue/products', 'sort_order' => 30],
                ],
            ],
            [
                'code' => 'inventory',
                'name' => 'Inventory',
                'icon' => 'ClipboardDocumentListIcon',
                'path' => null,
                'sort_order' => 30,
                'submenus' => [
                    ['code' => 'inv-warehouses', 'name' => 'Warehouses', 'icon' => 'BuildingStorefrontIcon', 'path' => '/inventory/warehouses', 'sort_order' => 10],
                    ['code' => 'inv-suppliers', 'name' => 'Suppliers', 'icon' => 'TruckIcon', 'path' => '/inventory/suppliers', 'sort_order' => 20],
                    ['code' => 'inv-stock', 'name' => 'Stock Levels', 'icon' => 'CubeIcon', 'path' => '/inventory/stock', 'sort_order' => 30],
                    ['code' => 'inv-purchase', 'name' => 'Purchase Orders', 'icon' => 'DocumentTextIcon', 'path' => '/inventory/purchase-orders', 'sort_order' => 40],
                ],
            ],
            [
                'code' => 'orders',
                'name' => 'Orders',
                'icon' => 'ShoppingCartIcon',
                'path' => null,
                'sort_order' => 40,
                'submenus' => [
                    ['code' => 'ord-all', 'name' => 'All Orders', 'icon' => 'QueueListIcon', 'path' => '/orders/all', 'sort_order' => 10],
                    ['code' => 'ord-pending', 'name' => 'Pending', 'icon' => 'ClockIcon', 'path' => '/orders/pending', 'sort_order' => 20],
                    ['code' => 'ord-shipping', 'name' => 'Shipping', 'icon' => 'TruckIcon', 'path' => '/orders/shipping', 'sort_order' => 30],
                    ['code' => 'ord-agents', 'name' => 'Shipping agents', 'icon' => 'GlobeAltIcon', 'path' => '/orders/agents', 'sort_order' => 35],
                    ['code' => 'ord-returns', 'name' => 'Returns', 'icon' => 'ArrowUturnLeftIcon', 'path' => '/orders/returns', 'sort_order' => 40],
                    ['code' => 'ord-refunds', 'name' => 'Refunds', 'icon' => 'CreditCardIcon', 'path' => '/orders/refunds', 'sort_order' => 50],
                ],
            ],
            [
                'code' => 'customers',
                'name' => 'Customers',
                'icon' => 'UsersIcon',
                'path' => null,
                'sort_order' => 50,
                'submenus' => [
                    ['code' => 'cus-messages', 'name' => 'Messages', 'icon' => 'ChatBubbleOvalLeftEllipsisIcon', 'path' => '/customers/messages', 'sort_order' => 5],
                    ['code' => 'cus-groups', 'name' => 'Groups', 'icon' => 'UserCircleIcon', 'path' => '/customers/groups', 'sort_order' => 10],
                    ['code' => 'cus-list', 'name' => 'All Customers', 'icon' => 'UserGroupIcon', 'path' => '/customers/all', 'sort_order' => 20],
                    ['code' => 'cus-reviews', 'name' => 'Reviews', 'icon' => 'ChatBubbleLeftRightIcon', 'path' => '/customers/reviews', 'sort_order' => 30],
                ],
            ],
            [
                'code' => 'marketing',
                'name' => 'Marketing',
                'icon' => 'MegaphoneIcon',
                'path' => null,
                'sort_order' => 60,
                'submenus' => [
                    ['code' => 'mkt-coupons', 'name' => 'Coupons', 'icon' => 'TicketIcon', 'path' => '/marketing/coupons', 'sort_order' => 10],
                    ['code' => 'mkt-discounts', 'name' => 'Discounts', 'icon' => 'ReceiptPercentIcon', 'path' => '/marketing/discounts', 'sort_order' => 20],
                    ['code' => 'mkt-banners', 'name' => 'Banners', 'icon' => 'PhotoIcon', 'path' => '/marketing/banners', 'sort_order' => 30],
                    ['code' => 'mkt-campaigns', 'name' => 'Campaigns', 'icon' => 'MegaphoneIcon', 'path' => '/marketing/campaigns', 'sort_order' => 40],
                ],
            ],
            [
                'code' => 'payments',
                'name' => 'Payments',
                'icon' => 'CreditCardIcon',
                'path' => null,
                'sort_order' => 70,
                'submenus' => [
                    ['code' => 'pay-gateways', 'name' => 'Gateways', 'icon' => 'GlobeAltIcon', 'path' => '/payments/gateways', 'sort_order' => 10],
                    ['code' => 'pay-transactions', 'name' => 'Transactions', 'icon' => 'BanknotesIcon', 'path' => '/payments/transactions', 'sort_order' => 20],
                    ['code' => 'pay-payouts', 'name' => 'Payouts', 'icon' => 'ArrowDownTrayIcon', 'path' => '/payments/payouts', 'sort_order' => 30],
                ],
            ],
            [
                'code' => 'sourcing',
                'name' => 'Sourcing',
                'icon' => 'GlobeAsiaAustraliaIcon',
                'path' => null,
                'sort_order' => 75,
                'submenus' => [
                    ['code' => 'src-requests', 'name' => 'Price requests', 'icon' => 'ClipboardDocumentListIcon', 'path' => '/sourcing/requests', 'sort_order' => 5],
                    ['code' => 'src-providers', 'name' => 'Providers', 'icon' => 'ShoppingBagIcon', 'path' => '/sourcing/providers', 'sort_order' => 10],
                ],
            ],
            [
                'code' => 'reports',
                'name' => 'Reports',
                'icon' => 'ChartBarIcon',
                'path' => null,
                'sort_order' => 80,
                'submenus' => [
                    ['code' => 'rep-sales', 'name' => 'Sales', 'icon' => 'ChartBarSquareIcon', 'path' => '/reports/sales', 'sort_order' => 10],
                    ['code' => 'rep-products', 'name' => 'Products', 'icon' => 'CubeIcon', 'path' => '/reports/products', 'sort_order' => 20],
                    ['code' => 'rep-customers', 'name' => 'Customers', 'icon' => 'UsersIcon', 'path' => '/reports/customers', 'sort_order' => 30],
                    ['code' => 'rep-traffic', 'name' => 'Traffic', 'icon' => 'GlobeAltIcon', 'path' => '/reports/traffic', 'sort_order' => 40],
                ],
            ],
            [
                'code' => 'settings',
                'name' => 'Settings',
                'icon' => 'Cog6ToothIcon',
                'path' => null,
                'sort_order' => 90,
                'submenus' => [
                    ['code' => 'set-general', 'name' => 'General', 'icon' => 'AdjustmentsHorizontalIcon', 'path' => '/settings/general', 'sort_order' => 10],
                    ['code' => 'set-store', 'name' => 'Store', 'icon' => 'BuildingStorefrontIcon', 'path' => '/settings/store', 'sort_order' => 20],
                    ['code' => 'set-shipping', 'name' => 'Shipping', 'icon' => 'TruckIcon', 'path' => '/settings/shipping', 'sort_order' => 30],
                    ['code' => 'set-tax', 'name' => 'Tax', 'icon' => 'ReceiptPercentIcon', 'path' => '/settings/tax', 'sort_order' => 40],
                    ['code' => 'set-users', 'name' => 'Users & Roles', 'icon' => 'ShieldCheckIcon', 'path' => '/settings/users', 'sort_order' => 50],
                ],
            ],
        ];

        foreach ($menuTree as $menuRow) {
            $subs = $menuRow['submenus'];
            unset($menuRow['submenus']);

            DB::table('menus')->updateOrInsert(
                ['code' => $menuRow['code']],
                array_merge($menuRow, ['is_active' => true, 'created_at' => $now, 'updated_at' => $now])
            );

            $menuId = DB::table('menus')->where('code', $menuRow['code'])->value('id');

            foreach ($subs as $sub) {
                DB::table('submenus')->updateOrInsert(
                    ['code' => $sub['code']],
                    array_merge($sub, [
                        'menu_id' => $menuId,
                        'is_active' => true,
                        'created_at' => $now,
                        'updated_at' => $now,
                    ])
                );
            }
        }

        $service = app(AdminPermissionService::class);

        // Admin — full access
        $adminId = DB::table('users')->where('email', 'admin@alladin.store')->value('id');
        if ($adminId) {
            $service->grantAllRights((int) $adminId);
        }

        // Manager — no users/settings tax, read+write elsewhere
        $managerId = DB::table('users')->where('email', 'manager@alladin.store')->value('id');
        if ($managerId && ! $this->hasRights((int) $managerId)) {
            $this->seedRightsForUser((int) $managerId, $actionIds, [
                'dashboard' => ['view'],
                'cat-categories' => ['view', 'add', 'edit', 'delete'],
                'cat-brands' => ['view', 'add', 'edit', 'delete'],
                'cat-products' => ['view', 'add', 'edit', 'delete'],
                'inv-warehouses' => ['view', 'add', 'edit'],
                'inv-suppliers' => ['view', 'add', 'edit'],
                'inv-stock' => ['view', 'edit'],
                'inv-purchase' => ['view', 'add', 'edit'],
                'ord-all' => ['view', 'edit'],
                'ord-pending' => ['view', 'edit'],
                'ord-shipping' => ['view', 'edit'],
                'ord-agents' => ['view', 'edit'],
                'ord-returns' => ['view', 'add', 'edit'],
                'ord-refunds' => ['view'],
                'cus-groups' => ['view', 'edit'],
                'cus-list' => ['view', 'edit'],
                'cus-reviews' => ['view', 'edit'],
                'mkt-coupons' => ['view', 'add', 'edit'],
                'pay-transactions' => ['view'],
                'rep-sales' => ['view'],
                'rep-products' => ['view'],
                'rep-customers' => ['view'],
                'set-general' => ['view'],
                'set-store' => ['view'],
                'set-shipping' => ['view'],
            ]);
        }

        // Staff — orders + read-only catalogue
        $staffId = DB::table('users')->where('email', 'staff@alladin.store')->value('id');
        if ($staffId && ! $this->hasRights((int) $staffId)) {
            $this->seedRightsForUser((int) $staffId, $actionIds, [
                'dashboard' => ['view'],
                'cat-categories' => ['view'],
                'cat-brands' => ['view'],
                'cat-products' => ['view'],
                'ord-all' => ['view'],
                'ord-pending' => ['view', 'edit'],
                'ord-shipping' => ['view'],
                'ord-agents' => ['view'],
                'ord-returns' => ['view'],
                'cus-list' => ['view'],
            ]);
        }

        $this->command?->info('AdminPermissionSeeder: menus, submenus, actions and user_rights ready.');
    }

    /** Defaults are only for new accounts: re-running this must never undo rights changed in the panel. */
    private function hasRights(int $userId): bool
    {
        return DB::table('user_rights')->where('user_id', $userId)->exists();
    }

    /** @param  Collection<string, int>  $actionIds */
    private function seedRightsForUser(int $userId, $actionIds, array $matrix): void
    {
        $now = now();
        DB::table('user_rights')->where('user_id', $userId)->delete();

        $rows = [];
        foreach ($matrix as $code => $actions) {
            $sub = DB::table('submenus')->where('code', $code)->first();
            if ($sub) {
                $menuId = $sub->menu_id;
                $submenuId = $sub->id;
            } else {
                $menu = DB::table('menus')->where('code', $code)->first();
                if (! $menu) {
                    continue;
                }
                $menuId = $menu->id;
                $submenuId = null;
            }

            foreach ($actions as $actionCode) {
                $actionId = $actionIds[$actionCode] ?? null;
                if (! $actionId) {
                    continue;
                }
                $rows[] = [
                    'user_id' => $userId,
                    'menu_id' => $menuId,
                    'submenu_id' => $submenuId,
                    'action_id' => $actionId,
                    'created_at' => $now,
                    'updated_at' => $now,
                ];
            }
        }

        if ($rows !== []) {
            DB::table('user_rights')->insert($rows);
        }
    }
}
