import React from "react";
import api from "@/api/http.js";
import { asList } from "@/utils/apiList.js";

export function useBanners(placement) {
  const [banners, setBanners] = React.useState([]);
  const [loading, setLoading] = React.useState(Boolean(placement));

  React.useEffect(() => {
    if (!placement) {
      setBanners([]);
      setLoading(false);
      return undefined;
    }

    let cancelled = false;
    setLoading(true);

    api
      .get("/api/v1/getBannersPublic", { params: { placement } })
      .then((res) => {
        if (!cancelled) setBanners(asList(res.data.banners));
      })
      .catch(() => {
        if (!cancelled) setBanners([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [placement]);

  return { banners, loading };
}
