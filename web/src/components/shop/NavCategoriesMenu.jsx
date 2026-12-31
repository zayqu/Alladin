import React from "react";
import { Link } from "react-router-dom";
import { ChevronDownIcon } from "@heroicons/react/24/outline";
import { fetchCategories } from "@/api/catalogue.js";
import { photoSources } from "@shared/mediaUrl.js";
import { categoryImageUrl } from "@/utils/catalogueMedia.js";

/** "Categories" opens the page. The list opens on hover, or with the arrow button for keyboard and touch. */
export default function NavCategoriesMenu() {
  const [categories, setCategories] = React.useState([]);
  const [open, setOpen] = React.useState(false);
  const closeTimer = React.useRef(null);
  const arrow = React.useRef(null);

  React.useEffect(() => {
    fetchCategories().then(setCategories).catch(() => setCategories([]));
  }, []);

  const enter = () => {
    window.clearTimeout(closeTimer.current);
    setOpen(true);
  };
  const leave = () => {
    closeTimer.current = window.setTimeout(() => setOpen(false), 120);
  };

  return (
    <li
      className="relative flex items-center"
      onMouseEnter={enter}
      onMouseLeave={leave}
      onKeyDown={(e) => {
        if (e.key !== "Escape" || !open) return;
        setOpen(false);
        arrow.current?.focus();
      }}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}
    >
      <Link to="/categories" className="store-nav-link !pr-1">Categories</Link>
      {categories.length > 0 && (
        <button ref={arrow} type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-controls="nav-categories" aria-label="List of categories" className="flex h-9 w-7 items-center justify-center rounded-lg">
          <ChevronDownIcon className="h-4 w-4" aria-hidden />
        </button>
      )}
      {open && categories.length > 0 && (
        <div id="nav-categories" className="absolute left-0 top-full z-50 min-w-[320px] pt-1">
          <div className="overflow-hidden rounded-lg border shadow-lg" style={{ background: "var(--bg-elevated)", borderColor: "var(--border)" }}>
            <ul className="grid max-h-[360px] grid-cols-2 gap-1 overflow-y-auto p-2">
              {categories.slice(0, 12).map((cat) => {
                const src = categoryImageUrl(cat);
                return (
                  <li key={cat.id}>
                    <Link to={`/categories/${cat.slug ?? cat.id}`} onClick={() => setOpen(false)} className="flex items-center gap-2 rounded-md px-2 py-2 text-sm hover:bg-black/5 dark:hover:bg-white/5">
                      {src ? (
                        <img {...photoSources(src, "32px")} alt="" loading="lazy" className="h-8 w-8 shrink-0 rounded border bg-white object-contain" style={{ borderColor: "var(--border)" }} />
                      ) : (
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded text-xs font-bold" style={{ background: "var(--bg-muted)", color: "var(--text-secondary)" }} aria-hidden>{cat.name?.charAt(0) ?? "?"}</span>
                      )}
                      <span className="line-clamp-2 font-medium leading-snug" data-own="1">{cat.name}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
            <div className="border-t text-center" style={{ borderColor: "var(--border)" }}>
              <Link to="/categories" onClick={() => setOpen(false)} className="block px-3 py-2.5 text-sm font-semibold">View all categories</Link>
            </div>
          </div>
        </div>
      )}
    </li>
  );
}
