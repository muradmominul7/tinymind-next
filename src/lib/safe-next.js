import { BUYNOW_MODE } from "@/lib/cart";

// The sign in page can send the customer back to the checkout after signing in (?next=...).
// Only these two addresses are accepted, so the "next" value can never lead to another site or page.
export function safeNext(value, lang) {
  const text = String(value ?? "");
  const allowed = [`/${lang}/checkout`, `/${lang}/checkout?mode=${BUYNOW_MODE}`];
  return allowed.includes(text) ? text : null;
}
