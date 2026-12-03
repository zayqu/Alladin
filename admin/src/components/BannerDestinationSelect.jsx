import React from "react";
import {
  CUSTOM_BANNER_DESTINATION,
  groupBannerDestinations,
  loadBannerDestinationOptions,
  resolveBannerDestinationValue,
} from "@/hooks/bannerDestinations.js";

const FIELD =
  "w-full px-4 py-2.5 bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 dark:placeholder-zinc-500 text-sm focus:outline-none focus:border-brand transition-colors";

const lbl = "block text-sm font-medium text-zinc-600 dark:text-zinc-300 mb-1.5";

export default function BannerDestinationSelect({ value, onChange, label = "CTA destination" }) {
  const [options, setOptions] = React.useState([]);
  const [loading, setLoading] = React.useState(true);
  const [selectValue, setSelectValue] = React.useState("");
  const [customUrl, setCustomUrl] = React.useState("");

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      const loaded = await loadBannerDestinationOptions();
      if (cancelled) return;
      setOptions(loaded);
      const resolved = resolveBannerDestinationValue(value, loaded);
      setSelectValue(resolved);
      if (resolved === CUSTOM_BANNER_DESTINATION) {
        setCustomUrl(value?.trim() ?? "");
      }
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  React.useEffect(() => {
    if (!options.length) return;
    const resolved = resolveBannerDestinationValue(value, options);
    setSelectValue(resolved);
    if (resolved === CUSTOM_BANNER_DESTINATION) {
      setCustomUrl(value?.trim() ?? "");
    }
  }, [value, options]);

  const emit = (nextSelect, nextCustom = customUrl) => {
    if (nextSelect === CUSTOM_BANNER_DESTINATION) {
      onChange(nextCustom.trim());
      return;
    }
    onChange(nextSelect);
  };

  const onSelectChange = (e) => {
    const next = e.target.value;
    setSelectValue(next);
    emit(next);
  };

  const onCustomChange = (e) => {
    const next = e.target.value;
    setCustomUrl(next);
    emit(CUSTOM_BANNER_DESTINATION, next);
  };

  const grouped = groupBannerDestinations(options.filter((o) => o.value !== CUSTOM_BANNER_DESTINATION));

  return (
    <div>
      <label className={lbl}>{label}</label>
      <select
        className={FIELD}
        value={selectValue}
        onChange={onSelectChange}
        disabled={loading}
      >
        {loading ? (
          <option value="">Loading destinations…</option>
        ) : (
          <>
            {grouped.map(([group, items]) => (
              <optgroup key={group} label={group}>
                {items.map((opt) => (
                  <option key={opt.value || "none"} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </optgroup>
            ))}
            <option value={CUSTOM_BANNER_DESTINATION}>Custom URL…</option>
          </>
        )}
      </select>
      {selectValue === CUSTOM_BANNER_DESTINATION ? (
        <input
          className={`${FIELD} font-mono text-xs mt-2`}
          value={customUrl}
          onChange={onCustomChange}
          placeholder="https://example.com or /products"
        />
      ) : null}
      <p className="text-[11px] text-zinc-500 mt-1">
        Paths like <code className="text-[10px]">/products</code> work on web and mobile. External URLs open in the browser.
      </p>
    </div>
  );
}
