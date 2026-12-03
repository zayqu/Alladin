export default function PageSpinner() {
  return (
    <div className="flex justify-center py-24">
      <div
        className="w-8 h-8 border-2 border-t-transparent rounded-full animate-spin"
        style={{ borderColor: "var(--brand-primary)", borderTopColor: "transparent" }}
      />
    </div>
  );
}
