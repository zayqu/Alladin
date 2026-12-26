export function BulkDeleteButton({ bulk }) {
  if (!bulk.canDelete || bulk.selected.length === 0) return null;
  return (
    <button type="button" onClick={() => void bulk.deleteSelected()} disabled={bulk.deleting} className="admin-btn-danger">
      {bulk.deleting ? "Deleting…" : `Delete selected (${bulk.selected.length})`}
    </button>
  );
}

export function BulkSelectAll({ bulk }) {
  return (
    <input
      type="checkbox"
      aria-label={`Select all loaded ${bulk.many}`}
      checked={bulk.allLoadedSelected}
      disabled={bulk.deleting || bulk.loadedIds.length === 0}
      onChange={(event) => bulk.toggleAll(event.target.checked)}
    />
  );
}

export function BulkSelectOne({ bulk, id, name }) {
  return (
    <input
      type="checkbox"
      aria-label={`Select ${name}`}
      checked={bulk.selected.includes(id)}
      disabled={bulk.deleting || bulk.isMaxed(id)}
      onChange={(event) => bulk.toggleOne(id, event.target.checked)}
    />
  );
}
