import React from "react";
import api from "@/api/http";

const ACTION_CODES = ["view", "add", "edit", "delete"];

const rightKey = (menuId, submenuId, actionId) => `${menuId}:${submenuId ?? "m"}:${actionId}`;

/**
 * Matrix editor for user_rights — menus × submenus × actions.
 */
const UserRightsEditor = ({ value, onChange }) => {
  const [catalog, setCatalog] = React.useState({ menus: [], actions: [] });
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    let cancel = false;
    (async () => {
      try {
        const { data } = await api.get("/api/v1/admin/getPermissionCatalog");
        if (!cancel) {
          setCatalog({
            menus: Array.isArray(data.menus) ? data.menus : [],
            actions: Array.isArray(data.actions) ? data.actions : [],
          });
        }
      } finally {
        if (!cancel) setLoading(false);
      }
    })();
    return () => { cancel = true; };
  }, []);

  const selected = React.useMemo(() => {
    const set = new Set();
    for (const r of value) {
      set.add(rightKey(r.menu_id, r.submenu_id ?? null, r.action_id));
    }
    return set;
  }, [value]);

  const toggle = (menuId, submenuId, actionId) => {
    const key = rightKey(menuId, submenuId, actionId);
    if (selected.has(key)) {
      onChange(value.filter((r) => rightKey(r.menu_id, r.submenu_id ?? null, r.action_id) !== key));
    } else {
      onChange([
        ...value,
        { menu_id: menuId, submenu_id: submenuId, action_id: actionId },
      ]);
    }
  };

  const toggleRow = (menuId, submenuId, checked) => {
    let next = [...value];
    for (const action of catalog.actions) {
      const key = rightKey(menuId, submenuId, action.id);
      next = next.filter((r) => rightKey(r.menu_id, r.submenu_id ?? null, r.action_id) !== key);
      if (checked) {
        next.push({ menu_id: menuId, submenu_id: submenuId, action_id: action.id });
      }
    }
    onChange(next);
  };

  if (loading) {
    return (
      <div className="flex justify-center py-10">
        <div className="h-7 w-7 animate-spin rounded-full border-2 border-brand border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <p className="text-xs text-zinc-500">
        Toggle rights per submenu. Changes are stored in <code className="text-zinc-400">user_rights</code> and enforced on login.
      </p>
      {catalog.menus.map((menu) => (
        <div
          key={menu.id}
          className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden"
        >
          <div className="px-4 py-2.5 bg-zinc-50 dark:bg-zinc-800/50 border-b border-zinc-200 dark:border-zinc-800 font-medium text-sm text-zinc-800 dark:text-zinc-200">
            {menu.name}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-zinc-200 dark:border-zinc-800">
                  <th className="text-left px-4 py-2 text-zinc-500 font-medium min-w-[140px]">Submenu</th>
                  {catalog.actions.map((a) => (
                    <th key={a.id} className="px-3 py-2 text-zinc-500 font-medium capitalize text-center w-16">
                      {a.name}
                    </th>
                  ))}
                  <th className="px-3 py-2 text-zinc-500 font-medium text-center w-16">All</th>
                </tr>
              </thead>
              <tbody>
                {(menu.submenus?.length
                  ? menu.submenus
                  : [{ id: null, name: menu.name, code: menu.code }]
                ).map((sub) => {
                  const submenuId = sub.id;
                  const allChecked = catalog.actions.every((a) =>
                    selected.has(rightKey(menu.id, submenuId, a.id))
                  );
                  return (
                    <tr key={`${menu.id}-${submenuId ?? "leaf"}`} className="border-b border-zinc-100 dark:border-zinc-800/80">
                      <td className="px-4 py-2 text-zinc-700 dark:text-zinc-300">{sub.name}</td>
                      {catalog.actions.map((a) => (
                        <td key={a.id} className="px-3 py-2 text-center">
                          <input
                            type="checkbox"
                            checked={selected.has(rightKey(menu.id, submenuId, a.id))}
                            onChange={() => toggle(menu.id, submenuId, a.id)}
                            className="rounded border-zinc-600 text-brand focus:ring-brand/40"
                          />
                        </td>
                      ))}
                      <td className="px-3 py-2 text-center">
                        <input
                          type="checkbox"
                          checked={allChecked}
                          onChange={(e) => toggleRow(menu.id, submenuId, e.target.checked)}
                          className="rounded border-zinc-600 text-brand focus:ring-brand/40"
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ))}
    </div>
  );
};

export default UserRightsEditor;
