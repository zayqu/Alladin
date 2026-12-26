import { FaApple, FaGooglePlay } from "react-icons/fa6";
import { useStoreThemeStore } from "@/stores/storeThemeStore.js";

/** App store icons, linked from the admin settings; nothing when no link is set. */
export default function AppLinks({ className = "" }) {
  const brand = useStoreThemeStore((s) => s.brand);
  const links = [
    ["Google Play", brand.android_app_url, FaGooglePlay],
    ["App Store", brand.ios_app_url, FaApple],
  ].filter(([, url]) => /^https:\/\//.test(url ?? ""));
  if (links.length === 0) return null;
  return (
    <div className={`flex items-center gap-1 ${className}`}>
      <span className="mr-1">Download the app from</span>
      {links.map(([name, url, Icon]) => (
        <a key={name} href={url} target="_blank" rel="noopener noreferrer" aria-label={`Download the app from ${name}`} title={name}
          className="inline-flex h-11 w-11 items-center justify-center" style={{ color: "var(--text-primary)" }}>
          <Icon className="h-6 w-6" aria-hidden />
        </a>
      ))}
    </div>
  );
}
