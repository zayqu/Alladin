import { Link } from "react-router-dom";
import { CHAT } from "@shared/messages.js";

/** Opens the conversation about one order, or the general one. Signed-out customers sign in first and come back to it. */
export default function WriteToUs({ order, product, label = CHAT.start, className = "btn-soft" }) {
  return <Link to={`/account/messages/${order ?? "general"}${product ? `?product=${product}` : ""}`} className={className}>{label}</Link>;
}
