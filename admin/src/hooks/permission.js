import { usePermissionStore, pathToSubmenuCode, pathRequiredAction, hasPermission } from "@/stores/permissionStore.js";

export function usePermissions() {
  const menus = usePermissionStore((s) => s.menus);
  const rights = usePermissionStore((s) => s.rights);
  const loaded = usePermissionStore((s) => s.loaded);
  const loading = usePermissionStore((s) => s.loading);
  const fetchMyPermissions = usePermissionStore((s) => s.fetchMyPermissions);
  const refreshPermissions = usePermissionStore((s) => s.refreshPermissions);

  return {
    menus,
    rights,
    isLoading: loading || !loaded,
    fetchMyPermissions,
    refreshPermissions,
    hasMenuAccess: (menuCode) => menus.some((m) => m.code === menuCode),
    hasSubmenuAccess: (submenuCode) => hasPermission(rights, submenuCode, "view"),
    canAction: (submenuCode, action) => hasPermission(rights, submenuCode, action),
    checkActionAccess: (submenuCode, action) => hasPermission(rights, submenuCode, action),
    canPath: (path) => {
      const code = pathToSubmenuCode(path);
      return code ? hasPermission(rights, code, "view") : false;
    },
    pathToSubmenuCode,
    pathRequiredAction,
  };
}
