import { Link, useLocation } from "react-router-dom";
import { useUnreadStore } from "@/stores/unreadStore.js";

const LINKS = [
  { to: "/account/orders", label: "Orders" },
  { to: "/account/requests", label: "Requests" },
  { to: "/account/notifications", label: "Notifications" },
  { to: "/account/messages", label: "Messages" },
  { to: "/account/wishlist", label: "Wishlist" },
  { to: "/account/profile", label: "Profile" },
];

const AccountNav = () => {
  const location = useLocation();
  const unread = useUnreadStore((s) => s.unread);
  const notices = useUnreadStore((s) => s.notices);
  const waiting = { "/account/messages": unread, "/account/notifications": notices };
  return (
    <nav
      className="hidden lg:flex gap-0 mb-8 flex-wrap border-b"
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
            className="text-sm font-semibold px-3 py-3 sm:px-4 -mb-px border-b-2 transition-colors"
            style={{
              color: active ? "var(--text-primary)" : "var(--text-muted)",
              borderColor: active ? "var(--brand-primary)" : "transparent",
            }}
          >
            {link.label}{waiting[link.to] ? ` (${waiting[link.to]})` : ""}
          </Link>
        );
      })}
    </nav>
  );
};

export default AccountNav;
