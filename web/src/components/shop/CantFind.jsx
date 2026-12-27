import { ChatBubbleLeftEllipsisIcon } from "@heroicons/react/24/outline";
import WriteToUs from "@/components/shop/WriteToUs.jsx";
import { CHAT } from "@shared/messages.js";

/** Asks the shop to look for something, in the messages, where a photo can be sent. */
export default function CantFind() {
  return (
    <section className="flex flex-wrap items-center gap-4 rounded-xl p-5" style={{ background: "var(--bg-elevated)" }}>
      <ChatBubbleLeftEllipsisIcon className="h-6 w-6 shrink-0" aria-hidden />
      <div className="min-w-0 flex-1 basis-60">
        <h2 className="font-semibold">{CHAT.findTitle}</h2>
        <p className="text-sm" style={{ color: "var(--text-secondary)" }}>{CHAT.findBody}</p>
      </div>
      <WriteToUs label={CHAT.findAction} className="btn-soft w-full sm:w-auto" />
    </section>
  );
}
