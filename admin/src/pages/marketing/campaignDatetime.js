/** @param {string|undefined|null} backend */
export function backendDateTimeToLocalInput(backend) {
  if (!backend) return "";
  const s = String(backend).trim();
  if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}/.test(s)) {
    return `${s.slice(0, 10)}T${s.slice(11, 16)}`;
  }
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(s)) return s.slice(0, 16);
  return s.slice(0, 16);
}

/** @param {string} local */
export function localInputToBackendDateTime(local) {
  if (!local || !local.trim()) return undefined;
  const t = local.trim();
  if (t.length === 16) return `${t.replace("T", " ")}:00`;
  return t.replace("T", " ");
}
