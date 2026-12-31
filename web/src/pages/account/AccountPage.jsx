import React from "react";
import { Link, Navigate } from "react-router-dom";
import { ArrowUturnLeftIcon, BellIcon, ChatBubbleLeftEllipsisIcon, ChevronRightIcon, CubeIcon, DocumentTextIcon, ShieldCheckIcon, HeartIcon, QuestionMarkCircleIcon, TagIcon, UserIcon } from "@heroicons/react/24/outline";
import { usePageHead } from "@/hooks/usePageHead.js";
import { useStoreThemeStore } from "@/stores/storeThemeStore.js";
import { useUnreadStore } from "@/stores/unreadStore.js";
import { useUserStore } from "@/stores/userStore.js";
import AccountAppearanceSection from "@/components/shop/AccountAppearanceSection.jsx";
import { NOTICES } from "@shared/notices.js";
import { ACCOUNT_GUEST } from "@shared/storefrontLabels.js";

function Rows({ rows }) {
  return (
    <nav className="store-group">
      {rows.filter(Boolean).map(({ to, Icon, title, hint }) => (
        <Link key={to} to={to} className="store-group__row !min-h-14">
          <Icon className="h-6 w-6 shrink-0" aria-hidden />
          <span className="min-w-0 flex-1">{title}</span>
          {hint ? <span className="text-sm font-semibold">{hint}</span> : null}
          <ChevronRightIcon className="h-5 w-5 shrink-0" style={{ color: "var(--text-muted)" }} aria-hidden />
        </Link>
      ))}
    </nav>
  );
}

/** The Account tab on a phone, the same list as in the app. A large screen has these links in its menu and footer. */
export default function AccountPage() {
  usePageHead("Account", { noindex: true });
  const user = useUserStore((s) => (s.token ? s.user ?? {} : null));
  const signOut = useUserStore((s) => s.signOut);
  const { has_returns_policy: hasReturns, has_terms: hasTerms } = useStoreThemeStore((s) => s.brand);
  const { unread, notices } = useUnreadStore();
  const [leaving, setLeaving] = React.useState(false);
  if (window.matchMedia("(min-width: 1024px)").matches) return <Navigate to="/account/orders" replace />;

  const leave = async () => {
    setLeaving(true);
    await signOut();
    window.location.assign("/");
  };
  return (
    <div className="space-y-7">
      <div>
        <h1 className="store-page-title">Account</h1>
        <p className="mt-1 break-words" style={{ color: "var(--text-secondary)" }}>{user ? user.name : ACCOUNT_GUEST.signInPrompt}</p>
      </div>
      {user ? (
        <Rows rows={[
          { to: "/account/orders", Icon: CubeIcon, title: "My orders" },
          { to: "/account/notifications", Icon: BellIcon, title: NOTICES.title, hint: notices ? `${notices} new` : "" },
          { to: "/account/requests", Icon: TagIcon, title: "Price requests" },
          { to: "/account/messages", Icon: ChatBubbleLeftEllipsisIcon, title: "Messages", hint: unread ? `${unread} new` : "" },
          { to: "/account/wishlist", Icon: HeartIcon, title: "Wishlist" },
          { to: "/account/profile", Icon: UserIcon, title: "Profile and password" },
        ]} />
      ) : (
        <div className="space-y-3">
          <Link to="/auth/login" className="btn-primary block w-full text-center">Sign in</Link>
          <Link to="/auth/register" className="btn-outline block w-full text-center">Create account</Link>
        </div>
      )}
      <AccountAppearanceSection />
      <Rows rows={[
        { to: "/help", Icon: QuestionMarkCircleIcon, title: "Help" },
        hasReturns && { to: "/returns", Icon: ArrowUturnLeftIcon, title: "Returns" },
        hasTerms && { to: "/terms", Icon: DocumentTextIcon, title: "Terms of service" },
        { to: "/privacy-policy", Icon: ShieldCheckIcon, title: "Privacy policy" },
      ]} />
      {user ? <button type="button" disabled={leaving} onClick={() => void leave()} className="btn-outline w-full disabled:opacity-60">Sign out</button> : null}
    </div>
  );
}
