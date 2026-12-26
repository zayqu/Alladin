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

export const RowSubmenuActions = ({ submenu, editTo, onDelete, EditIcon = PencilSquareIcon, editClassName = "admin-icon-btn" }) => (
  <div className="flex items-center ">
    <PermissionGate submenu={submenu} action="edit">
      <Link to={editTo} className={editClassName} aria-label="Edit">
        <EditIcon className="w-5 h-5" />
      </Link>
    </PermissionGate>
    {onDelete ? (
      <PermissionGate submenu={submenu} action="delete">
        <button
          type="button"
          onClick={onDelete}
          className="admin-icon-btn is-danger" aria-label="Delete"
        >
          <TrashIcon className="w-5 h-5" />
        </button>
      </PermissionGate>
    ) : null}
  </div>
);
