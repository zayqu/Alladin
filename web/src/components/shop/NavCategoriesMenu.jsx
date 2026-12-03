import React from "react";
import { Link } from "react-router-dom";
import api from "@/api/http.js";
import { asList } from "@/utils/apiList.js";
import { categoryImageUrl } from "@/utils/catalogueMedia.js";

export default function NavCategoriesMenu() {
  const [categories, setCategories] = React.useState([]);
  const [open, setOpen] = React.useState(false);
  const closeTimer = React.useRef(null);

  React.useEffect(() => {
    api
      .get("/api/v1/getCategoriesPublic")
      .then((r) => setCategories(asList(r.data.categories)))
      .catch(() => setCategories([]));
  }, []);

  const handleEnter = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    setOpen(true);
  };

  const handleLeave = () => {
    closeTimer.current = setTimeout(() => setOpen(false), 120);
  };

  return (
    <li
      className="relative"
      onMouseEnter={handleEnter}
      onMouseLeave={handleLeave}
    >
      <Link
        to="/categories"
        className="block px-5 py-3 text-sm font-medium text-white/90 hover:text-white hover:bg-white/10 transition-colors"
        aria-expanded={open}
        aria-haspopup="true"
      >
        Categories
      </Link>
      {open && categories.length > 0 && (
        <div
          className="absolute left-0 top-full pt-1 z-50 min-w-[320px]"
          onMouseEnter={handleEnter}
          onMouseLeave={handleLeave}
        >
          <div
            className="rounded-lg border shadow-lg overflow-hidden"
            style={{ background: "var(--bg-elevated)", borderColor: "var(--border)" }}
          >
            <div className="grid grid-cols-2 gap-1 p-2 max-h-[360px] overflow-y-auto">
              {categories.slice(0, 12).map((cat) => {
                const src = categoryImageUrl(cat);
                const to = `/categories/${cat.slug ?? cat.id}`;
                return (
                  <Link
                    key={cat.id}
                    to={to}
                    onClick={() => setOpen(false)}
                    className="flex items-center gap-2 px-2 py-2 rounded-md text-sm transition-colors hover:bg-black/5 dark:hover:bg-white/5"
                    style={{ color: "var(--text-primary)" }}
                  >
                    {src ? (
                      <img src={src} alt="" className="w-8 h-8 rounded object-cover shrink-0 border" style={{ borderColor: "var(--border)" }} />
                    ) : (
                      <span className="w-8 h-8 rounded shrink-0 flex items-center justify-center text-xs font-bold" style={{ background: "var(--bg-muted)", color: "var(--text-muted)" }}>
                        {cat.name?.charAt(0) ?? "?"}
                      </span>
                    )}
                    <span className="line-clamp-2 leading-snug font-medium">{cat.name}</span>
                  </Link>
                );
              })}
            </div>
            <div className="border-t px-3 py-2 text-center" style={{ borderColor: "var(--border)" }}>
              <Link to="/categories" onClick={() => setOpen(false)} className="text-xs font-semibold" style={{ color: "var(--accent)" }}>
                View all categories →
              </Link>
            </div>
          </div>
        </div>
      )}
    </li>
  );
}
