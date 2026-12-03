import { Link, useLocation } from "react-router-dom";

const LINKS = [
  { to: "/account/orders", label: "My Orders" },
  { to: "/account/wishlist", label: "Wishlist" },
  { to: "/account/profile", label: "Profile" },
];

const AccountNav = () => {
  const location = useLocation();
  return (
    <nav
      className="flex gap-0 mb-8 flex-wrap border-b"
      style={{ borderColor: "var(--border)" }}
      aria-label="Account"
    >
      {LINKS.map((link) => {
        const active =
          location.pathname === link.to || location.pathname.startsWith(`${link.to}/`);
        return (
          <Link
            key={link.to}
            to={link.to}
            className="text-sm font-semibold px-4 py-3 -mb-px border-b-2 transition-colors"
            style={{
              color: active ? "var(--brand-primary)" : "var(--text-muted)",
              borderColor: active ? "var(--brand-primary)" : "transparent",
            }}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
};

export default AccountNav;
