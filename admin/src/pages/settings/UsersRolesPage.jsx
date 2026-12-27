import React from "react";
import { Link } from "react-router-dom";
import { PlusIcon, PencilSquareIcon, TrashIcon, LockClosedIcon } from "@heroicons/react/24/outline";
import {
  HiOutlineClipboardDocumentList,
  HiOutlineKey,
  HiOutlineShieldCheck,
} from "react-icons/hi2";
import api from "@/api/http";
import { confirm } from "@/hooks/confirm.js";
import toast from "react-hot-toast";
import { formatApiErrorMessage } from "@/utils/apiError.js";
import { useUserStore } from "@/stores/userStore.js";
import { useInfiniteList } from "@/hooks/useInfiniteList.js";
import InfiniteScrollFooter, { ListSerialCell, ListSerialHeader } from "@/components/InfiniteScrollFooter.jsx";
import { paginatedPayload } from "@/utils/infiniteApi.js";
import PermissionGate from "@/components/PermissionGate.jsx";
import { serverDate } from "@shared/serverTime.js";

const AVATAR_COLORS = ["#c9973a", "#6f8fb5", "#5c9a77", "#9179a8", "#6b7280"];

const pickColor = (key) =>
  AVATAR_COLORS[Math.abs(Array.from(key).reduce((a, c) => a + c.charCodeAt(0), 0)) % AVATAR_COLORS.length];

const ROLE_BADGE_CLASS = {
  admin: "bg-purple-500/15 text-purple-400",
  manager: "bg-emerald-500/15 text-emerald-400",
  staff: "bg-zinc-200/60 dark:bg-zinc-700/50 text-zinc-500 dark:text-zinc-400",
};

const PERMISSION_HINTS = {
  admin: ["Full catalogue & orders", "Team & settings"],
  manager: ["Orders & catalogue", "Inventory & reviews"],
  staff: ["Orders (read/update)", "Catalogue (read)"],
};

const RolesTabCard = ({ name, Icon, color, subtitle, permissions }) => (
  <div className="admin-card p-5 space-y-4 hover:border-zinc-700 transition-colors">
    <div className="flex items-center gap-3">
      <div
        className="w-10 h-10 rounded-xl flex items-center justify-center text-xl"
        style={{
          backgroundColor: `${color}22`,
          border: `1px solid ${color}44`,
        }}
      >
        <Icon className="w-5 h-5" style={{ color }} />
      </div>
      <div>
        <h3 className="font-semibold text-zinc-900 dark:text-zinc-100">{name}</h3>
        <p className="text-xs text-zinc-500">{subtitle}</p>
      </div>
    </div>
    <div className="space-y-1.5">
      <p className="admin-stat-label">Access</p>
      <div className="flex flex-wrap gap-1.5">
        {permissions.map((perm) => (
          <span
            key={perm}
            className="px-2 py-0.5 bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400 rounded text-xs"
          >
            {perm}
          </span>
        ))}
      </div>
    </div>
    <div className="flex items-center gap-1.5 text-xs text-zinc-600">
      <LockClosedIcon className="w-3 h-3" aria-hidden /> Panel sign-in enforced by API
    </div>
  </div>
);

const UsersRolesPage = () => {
  const [tab, setTab] = React.useState("users");
  const authUserId = useUserStore((s) => s.user?.id);
  const [search, setSearch] = React.useState("");
  const [panelRoles, setPanelRoles] = React.useState([]);

  const fetchPage = React.useCallback(
    async (page) => {
      const { data } = await api.get("/api/v1/admin/getAdminUsers", {
        params: { search: search || undefined, page, per_page: 30 },
      });
      return paginatedPayload(data.users);
    },
    [search]
  );

  const { items: users, loading, loadingMore, hasMore, refresh, sentinelRef, total } = useInfiniteList({
    fetchPage,
    deps: [search],
    debounceMs: search ? 400 : 0,
    enabled: tab === "users",
  });

  React.useEffect(() => {
    let cancel = false;
    (async () => {
      try {
        const { data } = await api.get("/api/v1/admin/getPanelRoles");
        if (!cancel) setPanelRoles(Array.isArray(data.roles) ? data.roles : []);
      } catch {
        if (!cancel) setPanelRoles([]);
      }
    })();
    return () => { cancel = true; };
  }, []);

  const deleteUser = async (id, label) => {
    const ok = await confirm({
      title: `Remove ${label}?`,
      message: "They will lose admin access and signed-in sessions end immediately.",
      confirmLabel: "Remove",
    });
    if (!ok) return;
    try {
      await api.delete(`/api/v1/admin/deleteAdminUser/${id}`);
      toast.success("Team member removed");
      refresh();
    } catch (e) {
      toast.error(formatApiErrorMessage(e, "Could not remove user"));
    }
  };

  const tabs = [
    { label: "Users", value: "users" },
    { label: "Roles", value: "roles" },
    { label: "Activity log", value: "activity" },
  ];

  const roleCards = React.useMemo(
    () => [
      {
        key: "admin",
        label: panelRoles.find((r) => r.name === "admin")?.label ?? "Administrator",
        Icon: HiOutlineKey,
        color: "#c9973a",
        permissions: PERMISSION_HINTS.admin,
      },
      {
        key: "manager",
        label: panelRoles.find((r) => r.name === "manager")?.label ?? "Manager",
        Icon: HiOutlineShieldCheck,
        color: "#6f8fb5",
        permissions: PERMISSION_HINTS.manager,
      },
      {
        key: "staff",
        label: panelRoles.find((r) => r.name === "staff")?.label ?? "Staff",
        Icon: HiOutlineClipboardDocumentList,
        color: "#5c9a77",
        permissions: PERMISSION_HINTS.staff,
      },
    ],
    [panelRoles]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 sm:flex-nowrap">
        <div>
          <h1 className="admin-page-title">Users &amp; roles</h1>
          <p className="admin-page-subtitle">
            Admin-panel accounts (customers are managed under Customers).
          </p>
        </div>
        <PermissionGate submenu="set-users" action="add">
          <Link
            to="/settings/users/add"
            className="admin-btn-primary"
          >
            <PlusIcon className="w-4 h-4" aria-hidden /> Add member
          </Link>
        </PermissionGate>
      </div>

      <div className="flex items-center gap-1 border-b border-zinc-200 dark:border-zinc-800">
        {tabs.map((t) => (
          <button
            key={t.value}
            type="button"
            onClick={() => setTab(t.value)}
            className={`px-4 py-2.5 text-sm font-medium transition-colors border-b-2 -mb-px ${
              tab === t.value
                ? "text-brand border-brand"
                : "text-zinc-500 dark:text-zinc-400 border-transparent hover:text-zinc-200"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "users" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3 justify-between">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, or phone..."
              className="admin-input max-w-md w-full"
            />
            <span className="text-xs text-zinc-500">
              {total ?? users.length} members
            </span>
          </div>

          <div className="admin-card overflow-x-auto">
            {loading ? (
              <div className="flex items-center justify-center h-44">
                <div className="admin-spinner" />
              </div>
            ) : (
              <>
                <table className="admin-table">
                  <thead>
                    <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-100/70 dark:bg-zinc-800/40">
                      <ListSerialHeader />
                      <th>Member</th>
                      <th>Role</th>
                      <th>Joined</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((u, i) => {
                      const hue = pickColor(`${u.email ?? u.name ?? u.id}`);
                      const roleKey = String(u.role_name ?? "");
                      return (
                        <tr
                          key={u.id}
                          className=""
                        >
                          <ListSerialCell index={i} />
                          <td>
                            <div className="flex items-center gap-3">
                              <div
                                className="w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm shrink-0"
                                style={{
                                  backgroundColor: `${hue}33`,
                                  color: hue,
                                }}
                              >
                                {(u.name || "?").charAt(0)}
                              </div>
                              <div>
                                <p className="font-medium text-zinc-900 dark:text-zinc-100">{u.name}</p>
                                <p className="text-xs text-zinc-500">{u.email}</p>
                              </div>
                            </div>
                          </td>
                          <td>
                            <span
                              className={`px-2 py-1 rounded-full text-xs font-medium ${
                                ROLE_BADGE_CLASS[roleKey] ?? "bg-zinc-500/15 text-zinc-400"
                              }`}
                            >
                              {u.role_label ?? u.role_name}
                            </span>
                          </td>
                          <td className="text-zinc-500 text-xs">
                            {u.created_at ? serverDate(u.created_at).toLocaleDateString() : "—"}
                          </td>
                          <td>
                            <div className="flex items-center gap-2">
                              <PermissionGate submenu="set-users" action="edit">
                                <Link
                                  to={`/settings/users/edit/${u.id}`}
                                  className="admin-icon-btn"
                                >
                                  <PencilSquareIcon className="w-4 h-4" />
                                </Link>
                              </PermissionGate>
                              {authUserId && Number(authUserId) !== Number(u.id) && (
                                <PermissionGate submenu="set-users" action="delete">
                                  <button
                                    type="button"
                                    onClick={() => void deleteUser(u.id, u.name)}
                                    className="admin-icon-btn is-danger"
                                  >
                                    <TrashIcon className="w-4 h-4" />
                                  </button>
                                </PermissionGate>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                <InfiniteScrollFooter
                  sentinelRef={sentinelRef}
                  loading={loading}
                  loadingMore={loadingMore}
                  hasMore={hasMore}
                  itemCount={users.length}
                  total={total}
                  empty={users.length === 0}
                />
              </>
            )}
            {!loading && users.length === 0 && (
              <div className="text-center py-16 text-zinc-500 dark:text-zinc-400">
                No team members match your search.
              </div>
            )}
          </div>
        </div>
      )}

      {tab === "roles" && (
        <div className="space-y-4">
          <p className="text-sm text-zinc-500 max-w-2xl">
            Rights are stored in <strong className="text-zinc-700 dark:text-zinc-300">menus</strong>,{" "}
            <strong className="text-zinc-700 dark:text-zinc-300">submenus</strong>, <strong className="text-zinc-700 dark:text-zinc-300">actions</strong>, and{" "}
            <strong>rights</strong>. Edit a team member to assign menu visibility and add/edit/delete actions.
            Changes apply on next login (or immediately for the current session after save + reload).
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {roleCards.map((r) => (
              <RolesTabCard
                key={r.key}
                Icon={r.Icon}
                name={`${r.label}`}
                color={r.color}
                subtitle="Panel access"
                permissions={r.permissions}
              />
            ))}
          </div>
        </div>
      )}

      {tab === "activity" && (
        <div className="admin-card p-8 space-y-2">
          <p className="text-zinc-600 dark:text-zinc-300 font-medium">Activity log not implemented</p>
          <p className="text-sm text-zinc-500 max-w-lg mx-auto">
            Once audit events are persisted in the API, they will surface here automatically.
          </p>
        </div>
      )}
    </div>
  );
};

export default UsersRolesPage;
