import React from "react";
import { Link } from "react-router-dom";
import api from "@/api/http.js";
import { usePageHead } from "@/hooks/usePageHead.js";
import AccountShell from "@/components/shop/AccountShell.jsx";
import PageSpinner from "@/components/shop/PageSpinner.jsx";
import StoreNotice from "@/components/shop/StoreNotice.jsx";
import StorePanel from "@/components/shop/StorePanel.jsx";
import { EMAIL_CHOICES, makeUseNoticeSettings } from "@shared/noticeSettings.js";
import { NOTICES } from "@shared/notices.js";

const useNoticeSettings = makeUseNoticeSettings(React, api, "/api/v1");

/** Which emails the customer gets. */
export default function NoticeSettingsPage() {
  usePageHead(NOTICES.settingsTitle, { noindex: true });
  const { status, settings, saved, load, change, save } = useNoticeSettings();
  const muted = { color: "var(--text-secondary)" };
  return (
    <AccountShell title={NOTICES.settingsTitle}>
      <Link to="/account/notifications" className="mb-4 inline-block py-1 font-medium">‹ {NOTICES.title}</Link>
      {status === "loading" ? <PageSpinner /> : status === "failed" ? (
        <div className="space-y-4 py-16 text-center"><p className="font-semibold">{NOTICES.loadFailed}</p><button type="button" className="btn-primary" onClick={() => void load()}>{NOTICES.retry}</button></div>
      ) : (
        <form className="max-w-xl space-y-5" onSubmit={(e) => { e.preventDefault(); void save(); }}>
          {saved === "failed" ? <StoreNotice>{NOTICES.saveFailed}</StoreNotice> : null}
          <StorePanel title={NOTICES.always}><p>{NOTICES.alwaysBody}</p></StorePanel>
          <StorePanel>
            {settings.email ? <p className="break-words text-sm" style={muted}>{settings.email}</p> : <p className="text-sm">{NOTICES.noEmail}</p>}
            {EMAIL_CHOICES.map(([name, title, body]) => (
              <label key={name} className="flex cursor-pointer items-start gap-3">
                <input type="checkbox" checked={settings[name]} onChange={(e) => change(name, e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-(--brand-primary)" />
                <span><span className="block font-medium">{title}</span><span className="block text-sm" style={muted}>{body}</span></span>
              </label>
            ))}
          </StorePanel>
          <button type="submit" disabled={saved === "saving"} className="btn-primary w-full disabled:opacity-60">{saved === "saving" ? NOTICES.saving : saved === "saved" ? NOTICES.savedNow : NOTICES.save}</button>
          <p role="status" className="sr-only">{saved === "saved" ? NOTICES.savedNow : ""}</p>
        </form>
      )}
    </AccountShell>
  );
}
