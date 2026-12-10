"use server";

import { cookies } from "next/headers";
import { cartApi, tokenCookieName } from "@/lib/cart";
import { isLocale } from "@/lib/i18n";

// Apply or remove a coupon on the visitor's cart (POST /api/shop/apply-coupon and /remove-coupon).
// Returns only a code, the coupon box shows the text of the visitor's language:
// { ok: true } | { ok: false, status: "invalid" | "failed" }
// "invalid" = the shop refused the code (wrong, expired, not usable on this cart).
async function callCoupon(lang, path, body, buyNow) {
  if (!(await isLocale(lang))) return { ok: false, status: "failed" };

  // A coupon needs an existing cart; the cart is found by its token cookie.
  const token = (await cookies()).get(tokenCookieName(buyNow))?.value;
  if (!token) return { ok: false, status: "failed" };

  try {
    const cart = await cartApi(path, body, { token, locale: lang });
    return cart?.success === false ? { ok: false, status: "invalid" } : { ok: true };
  } catch (error) {
    if (error.status === 400 || error.status === 422) return { ok: false, status: "invalid" };

    console.error("coupon action failed", path, error.status ?? "", error.message, error.detail ?? "");
    return { ok: false, status: "failed" };
  }
}

export async function applyCoupon({ lang, code, buyNow = false }) {
  const clean = String(code ?? "").trim().slice(0, 50);
  if (!clean) return { ok: false, status: "invalid" };

  return callCoupon(lang, "/apply-coupon", { couponCode: clean }, buyNow);
}

export async function removeCoupon({ lang, buyNow = false }) {
  return callCoupon(lang, "/remove-coupon", {}, buyNow);
}
