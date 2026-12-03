import React from "react";
import { Link } from "react-router-dom";
import { PlusIcon, PencilSquareIcon, TrashIcon } from "@heroicons/react/24/outline";
import PermissionGate from "@/components/PermissionGate.jsx";

export const AddSubmenuButton = ({ submenu, to, label = "Add", className = "" }) => (
  <PermissionGate submenu={submenu} action="add">
    <Link to={to} className={`flex items-center gap-2 px-4 py-2 admin-btn-primary inline-flex text-sm ${className}`}>
      <PlusIcon className="w-4 h-4" aria-hidden />
      {label}
    </Link>
  </PermissionGate>
);

export const PermissionActionButton = ({ submenu, action = "add", className = "", children, ...props }) => (
  <PermissionGate submenu={submenu} action={action}>
    <button type="button" className={className} {...props}>
      {children}
    </button>
  </PermissionGate>
);

export const RowSubmenuActions = ({ submenu, editTo, onDelete, EditIcon = PencilSquareIcon, editClassName = "p-1.5 rounded-lg hover:bg-brand/15 text-zinc-400 hover:text-brand transition-colors" }) => (
  <div className="flex items-center gap-2">
    <PermissionGate submenu={submenu} action="edit">
      <Link to={editTo} className={editClassName}>
        <EditIcon className="w-4 h-4" />
      </Link>
    </PermissionGate>
    {onDelete ? (
      <PermissionGate submenu={submenu} action="delete">
        <button
          type="button"
          onClick={onDelete}
          className="p-1.5 rounded-lg hover:bg-red-500/15 text-zinc-400 hover:text-red-400 transition-colors"
        >
          <TrashIcon className="w-4 h-4" />
        </button>
      </PermissionGate>
    ) : null}
  </div>
);
