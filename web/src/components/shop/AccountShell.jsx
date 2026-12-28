import React from "react";
import { Link, useLocation } from "react-router-dom";
import AccountNav from "@/pages/account/AccountNav.jsx";
import { useUserStore } from "@/stores/userStore.js";

/** `bare`: on a phone only the content, for a page that needs the whole screen. */
export default function AccountShell({ title = "My Account", bare = false, children }) {
  const { pathname } = useLocation();
  const signOut = useUserStore((s) => s.signOut);
  const [leaving, setLeaving] = React.useState(false);
  const leave = async () => {
    setLeaving(true);
    await signOut();
    window.location.assign("/");
  };

  return (
    <div className="w-full">
      <div className={bare ? "hidden lg:block" : ""}>
      {/* A page of the Account list on a phone; the Orders tab has its own place. */}
      {/^\/account\/(?!orders)[^/]+\/?$/.test(pathname) ? <Link to="/account" className="mb-1 inline-block py-1 font-medium lg:hidden">‹ Account</Link> : null}
      <div className="mb-5 flex items-center justify-between gap-4">
        <h1 className="store-page-title">{title}</h1>
        <span className="hidden shrink-0 lg:block"><button type="button" disabled={leaving} onClick={() => void leave()} className="btn-outline disabled:opacity-60">Sign out</button></span>
      </div>
      <AccountNav />
      </div>
      {children}
    </div>
  );
}
