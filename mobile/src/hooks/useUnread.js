import React from "react";
import { useFocusEffect } from "@react-navigation/native";
import http from "../api/http";
import { useUserStore } from "../stores/userStore";

/** How many messages of the shop were not opened yet. Asked each time the page is opened. */
export function useUnread() {
  const token = useUserStore((s) => s.token);
  const [unread, setUnread] = React.useState(0);
  useFocusEffect(React.useCallback(() => {
    if (!token) return setUnread(0);
    http.get("/v1/customer/getUnreadMessages", { timeout: 10_000 }).then(({ data }) => setUnread(data.unread)).catch(() => {});
    return undefined;
  }, [token]));
  return unread;
}
