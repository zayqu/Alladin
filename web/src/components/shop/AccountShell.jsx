import React from "react";
import AccountNav from "@/pages/account/AccountNav.jsx";
import { useUserStore } from "@/stores/userStore.js";

export default function AccountShell({ title = "My Account", children }) {
  const signOut = useUserStore((s) => s.signOut);
  const [leaving, setLeaving] = React.useState(false);
  const leave = async () => {
    setLeaving(true);
    await signOut();
    window.location.assign("/");
  };

  return (
    <div className="w-full">
      <div className="mb-3 flex items-center justify-between gap-4">
        <h1 className="store-page-title">{title}</h1>
        <button type="button" disabled={leaving} onClick={() => void leave()} className="btn-outline shrink-0 disabled:opacity-60">Sign out</button>
      </div>
      <AccountNav />
      {children}
    </div>
  );
}
