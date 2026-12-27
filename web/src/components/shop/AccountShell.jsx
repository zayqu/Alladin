import React from "react";
import AccountNav from "@/pages/account/AccountNav.jsx";
import { useUserStore } from "@/stores/userStore.js";

/** `bare`: on a phone only the content, for a page that needs the whole screen. */
export default function AccountShell({ title = "My Account", bare = false, children }) {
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
      <div className="mb-3 flex items-center justify-between gap-4">
        <h1 className="store-page-title">{title}</h1>
        <button type="button" disabled={leaving} onClick={() => void leave()} className="btn-outline shrink-0 disabled:opacity-60">Sign out</button>
      </div>
      <AccountNav />
      </div>
      {children}
    </div>
  );
}
