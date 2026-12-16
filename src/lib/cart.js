import { cookies } from "next/headers";
import { bagistoFetch } from "./bagisto";

// The cart token is a secret: it lives in an httpOnly cookie and is only used on the server.
// "cart_count" is a plain cookie with just a number, so the header badge can show it without a server call.
export const TOKEN_COOKIE = "cart_token";
export const COUNT_COOKIE = "cart_count";
export const COOKIE_MAX_AGE = 60 * 60 * 24 * 30;

// "Buy now" uses its own separate cart, so the visitor's normal cart is never touched.
// Its token lives in its own httpOnly cookie, and the checkout page uses it only when the address
// carries ?mode=buy-now.
export const BUYNOW_COOKIE = "buynow_token";
export const BUYNOW_MAX_AGE = 60 * 60 * 24;
export const BUYNOW_MODE = "buy-now";

// Name of the cookie that holds the token of the cart in use (the normal cart or the "buy now" cart).
export function tokenCookieName(buyNow) {
  return buyNow === true ? BUYNOW_COOKIE : TOKEN_COOKIE;
}

// POST to a cart endpoint. revalidate: 0 means the answer is never cached (a cart is per person).
// Only these two calls may be repeated after a short backend problem: reading the cart and making an empty
// cart change nothing that matters. Adding, updating and removing are never repeated, so nothing is done twice.
const SAFE_TO_REPEAT = new Set(["/cart", "/cart-tokens"]);

export function cartApi(path, body, { token, locale } = {}) {
  return bagistoFetch(path, {
    method: "POST",
    body: JSON.stringify(body ?? {}),
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    locale,
    revalidate: 0,
    retries: SAFE_TO_REPEAT.has(path) ? 2 : 0,
  });
}

// Current cart for this visitor, or null when there is none yet.
// With { buyNow: true } it is the separate "buy now" cart.
export async function readCart(lang, { buyNow = false } = {}) {
  const token = (await cookies()).get(tokenCookieName(buyNow))?.value;
  if (!token) return null;

  try {
    return await cartApi("/cart", {}, { token, locale: lang });
  } catch (error) {
    // 404 = the cart behind this token no longer exists (e.g. it was emptied): treat as an empty cart.
    if (error.status !== 404) console.error("readCart failed", error.message);
    return null;
  }
}

// The API gives the cart line image as a JSON string with several sizes.
export function cartImage(item) {
  try {
    const data = typeof item.baseImage === "string" ? JSON.parse(item.baseImage) : item.baseImage;
    return data?.medium_image_url || data?.small_image_url || data?.original_image_url || null;
  } catch {
    return null;
  }
}
