/** One-tap filters: every choice is visible and the one in use is marked. */
export default function FilterChips({ label, options, value, onChange, disabled = false }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          disabled={disabled}
          onClick={() => onChange(option.value)}
          className="admin-chip"
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
