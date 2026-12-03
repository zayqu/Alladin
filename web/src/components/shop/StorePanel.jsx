/** Bordered panel used on cart, checkout, and filters */
export default function StorePanel({ title, children, className = "" }) {
  return (
    <section
      className={`border p-5 md:p-6 space-y-4 ${className}`}
      style={{
        background: "var(--bg-elevated)",
        borderColor: "var(--border)",
        borderRadius: "var(--radius-md)",
        boxShadow: "var(--shadow-card)",
      }}
    >
      {title ? (
        <h2 className="text-base font-bold pb-3 border-b" style={{ color: "var(--text-primary)", borderColor: "var(--border)" }}>
          {title}
        </h2>
      ) : null}
      {children}
    </section>
  );
}
