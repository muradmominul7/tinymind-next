"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { isLocale } from "@/lib/i18n";
import {
  BUYNOW_COOKIE,
  BUYNOW_MAX_AGE,
  cartApi,
  COOKIE_MAX_AGE,
  COUNT_COOKIE,
  TOKEN_COOKIE,
} from "@/lib/cart";

const base = {
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/",
  maxAge: COOKIE_MAX_AGE,
};

function remember(jar, token, cart) {
  jar.set(TOKEN_COOKIE, token, { ...base, httpOnly: true });
  jar.set(COUNT_COOKIE, String(Number(cart?.itemsQty) || 0), { ...base, httpOnly: false });
}

async function newToken() {
  const cart = await cartApi("/cart-tokens", {});
  return cart.cartToken;
}

function toInt(value, min, max) {
  const n = Number(value);
  return Number.isInteger(n) && n >= min && n <= max ? n : null;
}

// Runs one cart call. If the saved cart token is no longer accepted, starts a fresh cart once and retries.
async function withCart(lang, path, body) {
  const jar = await cookies();
  let token = jar.get(TOKEN_COOKIE)?.value;

  for (const attempt of [0, 1]) {
    try {
      if (!token) token = await newToken();
      const cart = await cartApi(path, body, { token, locale: lang });
      remember(jar, token, cart);
      return { ok: cart.success !== false, count: Number(cart.itemsQty) || 0 };
    } catch (error) {
      if (attempt === 0 && [401, 403, 404].includes(error.status)) {
        token = null;
        continue;
      }
      console.error("cart action failed", path, error.message);
      break;
    }
  }

  return { ok: false, count: Number(jar.get(COUNT_COOKIE)?.value) || 0 };
}

const invalid = { ok: false, count: 0 };

export async function addToCart({ productId, quantity = 1, lang }) {
  const id = toInt(productId, 1, 1_000_000_000);
  const qty = toInt(quantity, 1, 99);
  if (!id || !qty || !(await isLocale(lang))) return invalid;

  return withCart(lang, "/add-product-in-cart", { productId: id, quantity: qty });
}

// "Buy now": puts only this product into a brand-new, separate cart and remembers it in its own cookie.
// The visitor's normal cart (token and count cookies) is left exactly as it was.
export async function addBuyNowItem({ productId, quantity = 1, lang }) {
  const id = toInt(productId, 1, 1_000_000_000);
  const qty = toInt(quantity, 1, 99);
  if (!id || !qty || !(await isLocale(lang))) return { ok: false };

  try {
    const token = await newToken();
    const cart = await cartApi(
      "/add-product-in-cart",
      { productId: id, quantity: qty },
      { token, locale: lang },
    );
    if (cart.success === false) return { ok: false };

    (await cookies()).set(BUYNOW_COOKIE, token, {
      ...base,
      maxAge: BUYNOW_MAX_AGE,
      httpOnly: true,
    });
    return { ok: true };
  } catch (error) {
    console.error("buy now action failed", error.message);
    return { ok: false };
  }
}

export async function updateCartItem({ itemId, quantity, lang }) {
  const id = toInt(itemId, 1, 1_000_000_000);
  const qty = toInt(quantity, 1, 99);
  if (!id || !qty || !(await isLocale(lang))) return invalid;

  const result = await withCart(lang, "/update-cart-item", { cartItemId: id, quantity: qty });
  revalidatePath(`/${lang}/cart`);
  return result;
}

export async function removeCartItem({ itemId, lang }) {
  const id = toInt(itemId, 1, 1_000_000_000);
  if (!id || !(await isLocale(lang))) return invalid;

  const result = await withCart(lang, "/remove-cart-item", { cartItemId: id });

  // Bagisto closes a cart when its last item is removed, so that token is dead from now on.
  // Forget it, so the next "add to cart" starts a fresh cart instead of using the dead one.
  if (result.ok && result.count === 0) {
    const jar = await cookies();
    jar.delete(TOKEN_COOKIE);
    jar.set(COUNT_COOKIE, "0", { ...base, httpOnly: false });
  }

  revalidatePath(`/${lang}/cart`);
  return result;
}

// Changes the quantity of a line from the checkout page. Works for the normal cart and for the separate
// "buy now" cart (which updateCartItem does not know). The checkout page is refreshed with the new totals.
export async function updateCheckoutItem({ itemId, quantity, lang, buyNow = false }) {
  const id = toInt(itemId, 1, 1_000_000_000);
  const qty = toInt(quantity, 1, 99);
  if (!id || !qty || !(await isLocale(lang))) return invalid;

  if (buyNow !== true) {
    const result = await withCart(lang, "/update-cart-item", { cartItemId: id, quantity: qty });
    revalidatePath(`/${lang}/checkout`);
    return result;
  }

  const token = (await cookies()).get(BUYNOW_COOKIE)?.value;
  if (!token) return invalid;

  try {
    const cart = await cartApi("/update-cart-item", { cartItemId: id, quantity: qty }, { token, locale: lang });
    revalidatePath(`/${lang}/checkout`);
    return { ok: cart.success !== false, count: Number(cart.itemsQty) || 0 };
  } catch (error) {
    console.error("buy now quantity failed", error.message);
    return invalid;
  }
}
