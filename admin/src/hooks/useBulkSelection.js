import React from "react";

/**
 * Shared "select rows, then bulk-delete" state for admin list pages.
 * Mirrors the pattern already used on Products, just factored out so every
 * list page gets the same checkboxes and selection limit without copying it.
 *
 * @param {Array<{ id: number|string }>} items - currently loaded rows
 * @param {{ maxSelection?: number }} [options]
 */
export function useBulkSelection(items, { maxSelection = 500 } = {}) {
  const [selected, setSelected] = React.useState([]);

  const loadedIds = React.useMemo(
    () => items.slice(0, maxSelection).map((item) => item.id),
    [items, maxSelection]
  );
  const allLoadedSelected = loadedIds.length > 0 && loadedIds.every((id) => selected.includes(id));

  const toggleAll = (checked) => setSelected(checked ? loadedIds : []);

  const toggleOne = (id, checked) => {
    setSelected((ids) => (checked ? [...ids, id] : ids.filter((selectedId) => selectedId !== id)));
  };

  const isMaxed = (id) => selected.length >= maxSelection && !selected.includes(id);

  const clear = () => setSelected([]);

  const removeId = (id) => setSelected((ids) => ids.filter((selectedId) => selectedId !== id));

  return { selected, setSelected, loadedIds, allLoadedSelected, toggleAll, toggleOne, isMaxed, clear, removeId };
}
