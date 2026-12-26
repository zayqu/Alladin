import React from "react";

const KINDS = { "": "check", "#": "number", Image: "image", Logo: "image", Actions: "actions" };

function labelTable(table) {
  const heads = [...table.querySelectorAll(":scope > thead th")].map((th) => th.textContent.trim());
  const title = heads.findIndex((text) => !(text in KINDS));
  for (const row of table.querySelectorAll(":scope > tbody > tr")) {
    if (row.cells.length !== heads.length) continue;
    [...row.cells].forEach((cell, i) => {
      const kind = i === title ? "title" : i === heads.length - 1 && heads[i] === "" ? "actions" : (KINDS[heads[i]] ?? "");
      if (cell.dataset.label !== heads[i]) cell.dataset.label = heads[i];
      if (cell.dataset.cell !== kind) cell.dataset.cell = kind;
    });
  }
}

/** On phones the CSS shows each table row as a card. It needs every cell to know its column's name. */
export function useTableCards(ref) {
  React.useEffect(() => {
    const root = ref.current;
    if (!root) return undefined;
    const label = () => root.querySelectorAll("table.admin-table").forEach(labelTable);
    label();
    const observer = new MutationObserver(label);
    observer.observe(root, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [ref]);
}
