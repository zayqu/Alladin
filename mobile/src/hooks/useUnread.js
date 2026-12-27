import React from "react";
import { useFocusEffect } from "@react-navigation/native";
import http from "../api/http";
import { useUserStore } from "../stores/userStore";

const NOTHING = { messages: 0, notices: 0 };

/** What was not opened yet: messages of the shop, and news about orders and prices. Asked each time the page is opened. */
export function useUnread() {
  const token = useUserStore((s) => s.token);
  const [unread, setUnread] = React.useState(NOTHING);
  useFocusEffect(React.useCallback(() => {
    if (!token) return setUnread(NOTHING);
    http.get("/v1/customer/getUnreadMessages", { timeout: 10_000 }).then(({ data }) => setUnread({ messages: data.unread, notices: data.notices ?? 0 })).catch(() => {});
    return undefined;
  }, [token]));
  return unread;
}
