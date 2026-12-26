import React from "react";
import {
  HiOutlineBanknotes,
  HiOutlineBolt,
  HiOutlineBuildingLibrary,
  HiOutlineCreditCard,
  HiOutlineCurrencyDollar,
  HiOutlineDevicePhoneMobile,
  HiOutlineGlobeAlt,
  HiOutlineShoppingBag,
  HiOutlineSquares2X2,
  HiOutlineCog6Tooth,
  HiOutlineTruck,
  HiOutlineBuildingStorefront,
} from "react-icons/hi2";
import { FaBitcoin, FaPaypal } from "react-icons/fa6";
import { SiApplepay, SiGooglepay } from "react-icons/si";

export const paymentMethodIcon = (method) =>
  ({
    credit_card: HiOutlineCreditCard,
    paypal: FaPaypal,
    bank_transfer: HiOutlineBuildingLibrary,
    cash: HiOutlineBanknotes,
  }[method] ?? HiOutlineCreditCard);

export function PaymentMethodGlyph({ method, className }) {
  const Icon = paymentMethodIcon(method);
  return <Icon className={className} aria-hidden />;
}

export const gatewayIconByName = (name) => {
  const n = String(name || "").toLowerCase();
  if (n.includes("stripe")) return HiOutlineBolt;
  if (n.includes("paypal")) return FaPaypal;
  if (n.includes("bank") || n.includes("wire")) return HiOutlineBuildingLibrary;
  if (n.includes("cash") || n.includes("cod")) return HiOutlineBanknotes;
  if (n.includes("flutterwave")) return HiOutlineGlobeAlt;
  if (n.includes("pesa") || n.includes("mpesa")) return HiOutlineDevicePhoneMobile;
  if (n.includes("square")) return HiOutlineSquares2X2;
  if (n.includes("apple")) return SiApplepay;
  if (n.includes("google")) return SiGooglepay;
  if (n.includes("klarna")) return HiOutlineShoppingBag;
  if (n.includes("crypto")) return FaBitcoin;
  if (n.includes("custom")) return HiOutlineCog6Tooth;
  return HiOutlineCurrencyDollar;
};

/** Icon for a sourcing provider (1688, CJdropshipping, Alibaba.com, AliExpress, GullTrans, or a custom one). */
export const sourcingIconByName = (name) => {
  const n = String(name || "").toLowerCase();
  if (n.includes("1688")) return HiOutlineBuildingStorefront;
  if (n.includes("cj") || n.includes("dropship")) return HiOutlineTruck;
  if (n.includes("alibaba")) return HiOutlineGlobeAlt;
  if (n.includes("aliexpress")) return HiOutlineShoppingBag;
  if (n.includes("gulltrans") || n.includes("gull")) return HiOutlineTruck;
  if (n.includes("custom")) return HiOutlineCog6Tooth;
  return HiOutlineBuildingStorefront;
};
