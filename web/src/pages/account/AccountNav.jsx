import React from "react";
import { Link, useLocation } from "react-router-dom";
import { useUserStore } from "@/stores/userStore.js";

const LINKS = [
  { to: "/account/orders", label: "Orders" },
  { to: "/account/wishlist", label: "Wishlist" },
  { to: "/account/profile", label: "Profile" },
];

const AccountNav = () => {
  const location = useLocation();
  const signOut = useUserStore((s) => s.signOut);
  const [leaving, setLeaving] = React.useState(false);
  const leave = async () => {
    setLeaving(true);
    await signOut();
    window.location.assign("/");
  };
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
              color: active ? "var(--text-primary)" : "var(--text-muted)",
              borderColor: active ? "var(--brand-primary)" : "transparent",
            }}
          >
            {link.label}
          </Link>
        );
      })}
      <button
        type="button"
        disabled={leaving}
        onClick={() => void leave()}
        className="text-sm font-semibold px-4 py-3 sm:ml-auto disabled:opacity-60"
        style={{ color: "var(--text-primary)" }}
      >
        Sign out
      </button>
    </nav>
  );
};

export default AccountNav;
