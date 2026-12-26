import { HiOutlineBuildingLibrary, HiOutlineCreditCard, HiOutlineDevicePhoneMobile } from "react-icons/hi2";

export default function PaymentIcon({ method, className = "h-6 w-6" }) {
  const Icon = /transfer|bank|manual/i.test(method) ? HiOutlineBuildingLibrary : /azam|mobile|selcom/i.test(method) ? HiOutlineDevicePhoneMobile : HiOutlineCreditCard;
  return <Icon className={className} aria-hidden />;
}
