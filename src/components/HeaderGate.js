"use client";

import { usePathname } from "next/navigation";

const CHECKOUT = /^\/[^/]+\/checkout\/?$/;

// The checkout page shows a slim header (only the logo) instead of the full one, so the visitor
// can finish the order without distractions. Same idea as FooterGate, which removes the footer there.
export default function HeaderGate({ minimal, children }) {
  const pathname = usePathname();
  return CHECKOUT.test(pathname ?? "") ? minimal : children;
}
