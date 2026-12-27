import React from "react";
import { useLocation, useNavigationType } from "react-router-dom";

const places = new Map();

/** A new page opens at the top. Going back returns to the same place, once the list there has loaded again. */
export function usePagePosition() {
  const { pathname, search, key } = useLocation();
  const page = new URLSearchParams(search).get("page");
  const navigation = useNavigationType();

  React.useLayoutEffect(() => {
    const place = navigation === "POP" ? places.get(key) : 0;
    if (place != null) window.scrollTo(0, place);

    let tries = place ? 40 : 0;
    const timer = window.setInterval(() => {
      if (tries-- <= 0 || Math.abs(window.scrollY - place) < 2) window.clearInterval(timer);
      else window.scrollTo(0, place);
    }, 100);
    const stop = () => window.clearInterval(timer);
    const remember = () => places.set(window.history.state?.key ?? "default", window.scrollY);

    // The customer scrolling by hand always wins.
    ["wheel", "touchstart", "keydown"].forEach((e) => window.addEventListener(e, stop, { passive: true }));
    window.addEventListener("scroll", remember, { passive: true });
    return () => {
      stop();
      ["wheel", "touchstart", "keydown"].forEach((e) => window.removeEventListener(e, stop));
      window.removeEventListener("scroll", remember);
    };
    // Filters change the address but not the page, so only a new page moves the position.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, page]);
}
