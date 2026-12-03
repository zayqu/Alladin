<?php

namespace App\Services;

use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class AdminPermissionService
{
    /** @var array<int, array<string, true>>|null */
    private static ?array $cache = null;

    public function clearCache(): void
    {
        self::$cache = null;
    }

    public function userCan(int $userId, string $submenuCode, string $actionCode): bool
    {
        $rights = $this->rightsIndexForUser($userId);

        return isset($rights["{$submenuCode}.{$actionCode}"]);
    }

    /** @return array<string, true> */
    private function rightsIndexForUser(int $userId): array
    {
        if (self::$cache !== null && isset(self::$cache[$userId])) {
            return self::$cache[$userId];
        }

        $rows = DB::table('user_rights as ur')
            ->join('actions as a', 'a.id', '=', 'ur.action_id')
            ->leftJoin('submenus as s', 's.id', '=', 'ur.submenu_id')
            ->leftJoin('menus as m', 'm.id', '=', 'ur.menu_id')
            ->where('ur.user_id', $userId)
            ->where(function ($q) {
                $q->whereNull('s.id')->orWhere('s.is_active', true);
            })
            ->where(function ($q) {
                $q->whereNull('m.id')->orWhere('m.is_active', true);
            })
            ->select(
                's.code as submenu_code',
                'm.code as menu_code',
                'a.code as action_code'
            )
            ->get();

        $index = [];
        foreach ($rows as $row) {
            $scope = $row->submenu_code ?: $row->menu_code;
            if ($scope) {
                $index["{$scope}.{$row->action_code}"] = true;
            }
        }

        self::$cache ??= [];
        self::$cache[$userId] = $index;

        return $index;
    }

    /** Navigation tree + flat action keys for the signed-in user. */
    public function payloadForUser(int $userId): array
    {
        $rights = $this->rightsIndexForUser($userId);

        $menus = DB::table('menus')
            ->where('is_active', true)
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get();

        $submenus = DB::table('submenus')
            ->where('is_active', true)
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get()
            ->groupBy('menu_id');

        $nav = [];
        foreach ($menus as $menu) {
            $menuSubs = $submenus->get($menu->id, collect());
            $visibleSubs = [];

            foreach ($menuSubs as $sub) {
                if (! isset($rights["{$sub->code}.view"])) {
                    continue;
                }
                $actions = $this->actionCodesForSubmenu($rights, $sub->code);
                $visibleSubs[] = [
                    'id' => $sub->id,
                    'code' => $sub->code,
                    'name' => $sub->name,
                    'icon' => $sub->icon,
                    'path' => $sub->path,
                    'actions' => $actions,
                ];
            }

            $menuActions = $this->actionCodesForSubmenu($rights, $menu->code);
            $menuVisible = $menuSubs->isEmpty()
                ? isset($rights["{$menu->code}.view"])
                : count($visibleSubs) > 0;

            if (! $menuVisible) {
                continue;
            }

            $nav[] = [
                'id' => $menu->id,
                'code' => $menu->code,
                'name' => $menu->name,
                'icon' => $menu->icon,
                'path' => $menu->path,
                'actions' => $menuActions,
                'submenus' => $visibleSubs,
            ];
        }

        return [
            'menus' => $nav,
            'rights' => array_keys($rights),
        ];
    }

    /** @param  array<string, true>  $rights */
    private function actionCodesForSubmenu(array $rights, string $code): array
    {
        $actions = [];
        foreach (['view', 'add', 'edit', 'delete'] as $action) {
            if (isset($rights["{$code}.{$action}"])) {
                $actions[] = $action;
            }
        }

        return $actions;
    }

    /** Full catalogue for the rights editor (admin UI). */
    public function catalog(): array
    {
        $actions = DB::table('actions')->orderBy('sort_order')->get(['id', 'code', 'name']);

        $menus = DB::table('menus')
            ->where('is_active', true)
            ->orderBy('sort_order')
            ->get();

        $submenus = DB::table('submenus')
            ->where('is_active', true)
            ->orderBy('sort_order')
            ->get()
            ->groupBy('menu_id');

        $tree = [];
        foreach ($menus as $menu) {
            $subs = ($submenus->get($menu->id, collect()))->map(fn ($s) => [
                'id' => $s->id,
                'code' => $s->code,
                'name' => $s->name,
                'path' => $s->path,
            ])->values();

            $tree[] = [
                'id' => $menu->id,
                'code' => $menu->code,
                'name' => $menu->name,
                'path' => $menu->path,
                'submenus' => $subs->values()->all(),
            ];
        }

        return [
            'menus' => $tree,
            'actions' => $actions,
        ];
    }

    public function rightsForUser(int $userId): Collection
    {
        return DB::table('user_rights as ur')
            ->join('menus as m', 'm.id', '=', 'ur.menu_id')
            ->leftJoin('submenus as s', 's.id', '=', 'ur.submenu_id')
            ->join('actions as a', 'a.id', '=', 'ur.action_id')
            ->where('ur.user_id', $userId)
            ->select(
                'ur.id',
                'ur.menu_id',
                'ur.submenu_id',
                'ur.action_id',
                'm.code as menu_code',
                's.code as submenu_code',
                'a.code as action_code'
            )
            ->orderBy('m.sort_order')
            ->orderBy('s.sort_order')
            ->orderBy('a.sort_order')
            ->get();
    }

    /** @param  list<array{menu_id:int, submenu_id?:int|null, action_id:int}>  $rights */
    public function syncUserRights(int $userId, array $rights): void
    {
        DB::transaction(function () use ($userId, $rights) {
            DB::table('user_rights')->where('user_id', $userId)->delete();

            $now = now();
            $rows = [];
            foreach ($rights as $row) {
                if (empty($row['menu_id']) || empty($row['action_id'])) {
                    continue;
                }
                $rows[] = [
                    'user_id' => $userId,
                    'menu_id' => (int) $row['menu_id'],
                    'submenu_id' => isset($row['submenu_id']) ? (int) $row['submenu_id'] : null,
                    'action_id' => (int) $row['action_id'],
                    'created_at' => $now,
                    'updated_at' => $now,
                ];
            }

            if ($rows !== []) {
                DB::table('user_rights')->insert($rows);
            }
        });

        $this->clearCache();
    }

    public function grantAllRights(int $userId): void
    {
        $catalog = $this->catalog();
        $actionIds = DB::table('actions')->pluck('id', 'code');
        $rights = [];

        foreach ($catalog['menus'] as $menu) {
            $subs = $menu['submenus'] ?? [];
            if ($subs === [] && ! empty($menu['path'])) {
                foreach ($actionIds as $actionId) {
                    $rights[] = [
                        'menu_id' => $menu['id'],
                        'submenu_id' => null,
                        'action_id' => $actionId,
                    ];
                }
                continue;
            }
            foreach ($subs as $sub) {
                foreach ($actionIds as $actionId) {
                    $rights[] = [
                        'menu_id' => $menu['id'],
                        'submenu_id' => $sub['id'],
                        'action_id' => $actionId,
                    ];
                }
            }
        }

        $this->syncUserRights($userId, $rights);
    }
}
