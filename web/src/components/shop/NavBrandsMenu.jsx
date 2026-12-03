import React from "react";
import { Link } from "react-router-dom";
import api from "@/api/http.js";
import { asList } from "@/utils/apiList.js";
import { brandLogoUrl } from "@/utils/catalogueMedia.js";

export default function NavBrandsMenu() {
  const [brands, setBrands] = React.useState([]);
  const [open, setOpen] = React.useState(false);
  const closeTimer = React.useRef(null);

  React.useEffect(() => {
    api
      .get("/api/v1/getBrandsPublic", { params: { per_page: 24 } })
      .then((r) => setBrands(asList(r.data.brands)))
      .catch(() => setBrands([]));
  }, []);

  const handleEnter = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    setOpen(true);
  };

  const handleLeave = () => {
    closeTimer.current = setTimeout(() => setOpen(false), 120);
  };

  return (
    <li className="relative" onMouseEnter={handleEnter} onMouseLeave={handleLeave}>
      <Link
        to="/brands"
        className="block px-5 py-3 text-sm font-medium text-white/90 hover:text-white hover:bg-white/10 transition-colors"
        aria-expanded={open}
        aria-haspopup="true"
      >
        Brands
      </Link>
      {open && brands.length > 0 && (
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
              {brands.slice(0, 12).map((b) => {
                const src = brandLogoUrl(b);
                const to = `/brands/${b.slug ?? b.id}`;
                return (
                  <Link
                    key={b.id}
                    to={to}
                    onClick={() => setOpen(false)}
                    className="flex items-center gap-2 px-2 py-2 rounded-md text-sm transition-colors hover:bg-black/5 dark:hover:bg-white/5"
                    style={{ color: "var(--text-primary)" }}
                  >
                    {src ? (
                      <img src={src} alt="" className="w-8 h-8 rounded object-contain shrink-0 border p-0.5" style={{ borderColor: "var(--border)", background: "var(--bg-muted)" }} />
                    ) : (
                      <span className="w-8 h-8 rounded shrink-0 flex items-center justify-center text-xs font-bold" style={{ background: "var(--bg-muted)", color: "var(--text-muted)" }}>
                        {b.name?.charAt(0) ?? "?"}
                      </span>
                    )}
                    <span className="line-clamp-2 leading-snug font-medium">{b.name}</span>
                  </Link>
                );
              })}
            </div>
            <div className="border-t px-3 py-2 text-center" style={{ borderColor: "var(--border)" }}>
              <Link to="/brands" onClick={() => setOpen(false)} className="text-xs font-semibold" style={{ color: "var(--accent)" }}>
                View all brands →
              </Link>
            </div>
          </div>
        </div>
      )}
    </li>
  );
}
