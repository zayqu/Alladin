import AccountNav from "@/pages/account/AccountNav.jsx";

export default function AccountShell({ title = "My Account", children }) {
  return (
    <div className="max-w-5xl mx-auto w-full">
      <h1 className="store-page-title mb-2">{title}</h1>
      <AccountNav />
      {children}
    </div>
  );
}
