/** White box with an optional title: cart, checkout, orders, account. */
export default function StorePanel({ title, children, className = "" }) {
  return (
    <section className={`space-y-4 p-5 md:p-6 ${className}`} style={{ background: "var(--bg-elevated)", borderRadius: "var(--radius-lg)" }}>
      {title ? <h2 className="text-lg font-semibold" style={{ color: "var(--text-primary)" }}>{title}</h2> : null}
      {children}
    </section>
  );
}
