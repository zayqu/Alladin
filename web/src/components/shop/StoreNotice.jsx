/** A short message about what is on the page, with one action at most. */
export default function StoreNotice({ children, action, className = "" }) {
  return (
    <div role="status" className={`flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg px-4 py-3 ${className}`} style={{ background: "var(--brand-primary-soft)", color: "var(--text-primary)" }}>
      <p className="min-w-0 flex-1 basis-60 text-sm">{children}</p>
      {action}
    </div>
  );
}
