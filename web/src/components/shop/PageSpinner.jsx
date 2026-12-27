export default function PageSpinner({ label = "Loading…" }) {
  return (
    <div role="status" className="flex justify-center py-24">
      <div
        className="h-8 w-8 animate-spin rounded-full border-2 border-t-transparent"
        style={{ borderColor: "var(--brand-ink)", borderTopColor: "transparent" }}
        aria-hidden
      />
      <span className="sr-only">{label}</span>
    </div>
  );
}
