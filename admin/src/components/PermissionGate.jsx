import React from "react";
import { usePermissions } from "@/hooks/permission.js";
import { hasPermission } from "@/stores/permissionStore.js";

/** Hide children unless the user has the given submenu + action right. */
const PermissionGate = ({ submenu, action = "view", children, fallback = null }) => {
  const { rights, isLoading } = usePermissions();
  if (isLoading) return null;
  if (!submenu || !hasPermission(rights, submenu, action)) return fallback;
  return children;
};

export default PermissionGate;
