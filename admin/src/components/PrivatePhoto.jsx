import React from "react";
import api from "@/api/http";

/** A customer's private picture: read with your own sign-in, never through an open address. */
export default function PrivatePhoto({ path, base = "admin", alt = "", className = "h-14 w-14", opens = false }) {
  const [url, setUrl] = React.useState("");
  React.useEffect(() => {
    if (!path) return undefined;
    let address = "";
    let active = true;
    api.get(`/api/v1/${base}/${path}`, { responseType: "blob" })
      .then(({ data }) => {
        if (!active) return;
        address = URL.createObjectURL(data);
        setUrl(address);
      })
      .catch(() => {});
    return () => {
      active = false;
      setUrl("");
      if (address) URL.revokeObjectURL(address);
    };
  }, [path, base]);
  if (!url) return <span className={`${className} block shrink-0 rounded-lg bg-zinc-100 dark:bg-zinc-800`} />;
  const picture = <img src={url} alt={alt} className={`${className} shrink-0 rounded-lg bg-white object-cover`} />;
  return opens ? <a href={url} target="_blank" rel="noreferrer">{picture}</a> : picture;
}
