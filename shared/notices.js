/* Notifications for the customer: the same words and rules on the website and in the app. */

export const NOTICES = {
  title: "Notifications",
  needs: "Needs action",
  earlier: "Earlier",
  emptyTitle: "Nothing new",
  emptyBody: "We tell you here about your orders, prices and messages.",
  emptyGroup: "Nothing here",
  loadFailed: "We can’t load your notifications right now.",
  saved: (time) => `Showing what we knew at ${time}.`,
  retry: "Try again",
  older: "Show older",
  settings: "Choose what we send you",
  settingsTitle: "What we send you",
  always: "Always sent",
  alwaysBody: "Invoices, receipts and a new password you asked for.",
  orders: "Email about orders",
  ordersBody: "Your shipping price, or a payment we could not find",
  messages: "Email about prices and messages",
  messagesBody: "A price is ready, or we wrote to you",
  noEmail: "Your account has no email address. Add one in your profile to get emails.",
  save: "Save",
  saving: "Saving…",
  savedNow: "Saved",
  saveFailed: "We couldn’t save it. Your old choice still counts. Try again.",
  phoneTitle: "Notifications on this phone",
  phoneOn: "They are on. You can switch them off in your phone’s settings.",
  phoneAsk: "Hear at once when your price is ready or your order moves.",
  phoneButton: "Turn on",
  phoneBlocked: "They are switched off for Alladin in your phone’s settings.",
  phoneSettings: "Open settings",
  phoneFailed: "Couldn’t turn them on. Try again later.",
  newLabel: "New",
};

export const NOTICE_GROUPS = [["", "All"], ["action", "Needs action"], ["orders", "Orders"], ["requests", "Prices"], ["messages", "Messages"]];

/** Conversations with something unread come first: somebody waits for an answer. */
export function noticeRows(data) {
  return [
    ...(data?.conversations ?? []).map((c) => ({
      key: `chat-${c.target.id}`, group: "messages", title: c.unread === 1 ? "New message from Alladin" : `${c.unread} new messages from Alladin`,
      body: null, about: c.about, created_at: c.created_at, action: "Read", changed: null, new: true, target: c.target,
    })),
    ...(data?.notices ?? []).map((n) => ({ ...n, key: `notice-${n.id}` })),
  ];
}

export const inNoticeGroup = (row, group) => !group || (group === "action" ? Boolean(row.action) : row.group === group);

/** Two parts, as in "Needs action" and "Earlier"; an empty one is left out. */
export function noticeSections(rows, group) {
  const shown = rows.filter((row) => inNoticeGroup(row, group));
  return [
    { title: NOTICES.needs, data: shown.filter((row) => row.action) },
    { title: NOTICES.earlier, data: shown.filter((row) => !row.action) },
  ].filter((section) => section.data.length > 0);
}

/** The newest notice on the screen, to mark as read. */
export const newestNotice = (data) => Math.max(0, ...(data?.notices ?? []).map((n) => n.id));

export const mergeOlder = (now, older) => ({ ...now, notices: [...now.notices, ...older.notices.filter((n) => !now.notices.some((m) => m.id === n.id))], more: older.more });

/** Where a tap leads, on the website. */
export function noticePath(target) {
  switch (target?.type) {
    case "order": return `/account/orders/${target.id}`;
    case "request": return `/account/requests/${target.id}`;
    case "messages": return `/account/messages/${target.id}`;
    default: return "/account/notifications";
  }
}

/** Where a tap leads, in the app: [screen, parameters]. Only screens this version knows. */
export function noticeScreen(target) {
  const id = String(target?.id ?? "");
  if (target?.type === "order" && /^\d+$/.test(id)) return ["AccountOrderDetail", { orderId: Number(id) }];
  if (target?.type === "request" && /^\d+$/.test(id)) return ["Request", { id }];
  if (target?.type === "messages" && /^(general|\d+|request-\d+)$/.test(id)) return ["Conversation", { topic: id }];
  return ["Notifications", undefined];
}
