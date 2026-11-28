"use server";

import { isLocale } from "@/lib/i18n";
import { getCustomerToken } from "@/lib/customer";
import { fetchWishlistIds, toggleResult, toggleWishlistItem } from "@/lib/wishlist";

// Adds the product to the wishlist, or removes it when it is already there. Bagisto's answer says which of the
// two happened. If it does not, the list is asked again, so the hearts always show what Bagisto really holds.
export async function toggleWishlistAction(lang, productId) {
  const id = Number(productId);
  if (!(await isLocale(lang)) || !Number.isInteger(id) || id < 1) return { ok: false };

  const token = await getCustomerToken();
  if (!token) return { ok: false, reason: "signin" };

  try {
    const wishlisted = toggleResult(await toggleWishlistItem(token, id, lang));

    if (wishlisted !== null) return { ok: true, wishlisted };

    return { ok: true, ids: await fetchWishlistIds(token, lang) };
  } catch (error) {
    console.error("wishlist toggle failed", error.status ?? "", error.message, error.detail ?? "");
    return { ok: false, reason: error.status === 401 ? "signin" : "error" };
  }
}
