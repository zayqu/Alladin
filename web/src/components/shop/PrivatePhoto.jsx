import React from "react";
import { HiOutlineCube } from "react-icons/hi2";
import api from "@/api/http.js";

/** A picture only the signed-in customer may see: read with their own sign-in, never through an open address. */
export default function PrivatePhoto({ path, alt = "", className = "h-16 w-16", opens = false }) {
  const [url, setUrl] = React.useState("");
  React.useEffect(() => {
    if (!path) return undefined;
    let address = "";
    let active = true;
    api.get(`/api/v1/customer/${path}`, { responseType: "blob", timeout: 60_000 })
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
  }, [path]);

  const box = `${className} shrink-0 rounded-lg`;
  if (!url) return <span className={`${box} flex items-center justify-center`} style={{ background: "var(--bg-muted)" }}><HiOutlineCube className="h-6 w-6" style={{ color: "var(--text-muted)" }} aria-hidden /></span>;
  const picture = <img src={url} alt={alt} className={`${box} bg-white object-cover`} />;
  return opens ? <a href={url} target="_blank" rel="noreferrer">{picture}</a> : picture;
}
