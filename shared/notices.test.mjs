import assert from "node:assert/strict";
import test from "node:test";
import { mergeOlder, newestNotice, noticeRows, noticeScreen, noticeSections } from "./notices.js";

const data = {
  conversations: [{ unread: 2, about: "ALL-1", created_at: "x", target: { type: "messages", id: "request-3" } }],
  notices: [{ id: 9, group: "requests", action: "Review", title: "a" }, { id: 8, group: "orders", action: null, title: "b" }],
  more: true,
};

test("what needs an answer stands first", () => {
  const rows = noticeRows(data);
  assert.deepEqual(noticeSections(rows, "").map((s) => s.data.map((r) => r.key)), [["chat-request-3", "notice-9"], ["notice-8"]]);
  assert.deepEqual(noticeSections(rows, "orders").map((s) => s.data.length), [1]);
  assert.deepEqual(noticeSections(rows, "action").map((s) => s.data.length), [2]);
  assert.equal(newestNotice(data), 9);
  assert.equal(newestNotice({ notices: [] }), 0);
});

test("older ones are added once", () => {
  assert.deepEqual(mergeOlder(data, { notices: [{ id: 8 }, { id: 7 }], more: false }).notices.map((n) => n.id), [9, 8, 7]);
});

test("a tap opens only known places", () => {
  assert.deepEqual(noticeScreen({ type: "order", id: "12" }), ["AccountOrderDetail", { orderId: 12 }]);
  assert.deepEqual(noticeScreen({ type: "messages", id: "request-3" }), ["Conversation", { topic: "request-3" }]);
  assert.equal(noticeScreen({ type: "order", id: "../x" })[0], "Notifications");
  assert.equal(noticeScreen(undefined)[0], "Notifications");
});
