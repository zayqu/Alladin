import { ChatBubbleLeftEllipsisIcon } from "@heroicons/react/24/outline";
import { Link } from "react-router-dom";
import { CHAT } from "@shared/messages.js";
import { REQUESTS } from "@shared/requests.js";

/** Asks the shop to look for something, with photos and a quantity, and gets a price. */
export default function CantFind() {
  return (
    <section className="flex flex-wrap items-center gap-4 rounded-xl p-5" style={{ background: "var(--bg-elevated)" }}>
      <ChatBubbleLeftEllipsisIcon className="h-6 w-6 shrink-0" aria-hidden />
      <div className="min-w-0 flex-1 basis-60">
        <h2 className="font-semibold">{CHAT.findTitle}</h2>
        <p className="text-sm" style={{ color: "var(--text-secondary)" }}>{CHAT.findBody}</p>
      </div>
      <Link to="/account/requests/new" className="btn-soft w-full text-center sm:w-auto">{REQUESTS.ask}</Link>
    </section>
  );
}
