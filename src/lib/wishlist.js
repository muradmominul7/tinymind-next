import { customerApi, listItems } from "./customer";

// The wishlist of a signed-in customer, through the Bagisto API (GET /wishlists, POST /wishlists/toggle).
// What the API (bagisto-api, WishlistTest) says: GET /wishlists answers a plain list of items with id, product,
// customer, channel, createdAt, updatedAt (?order=desc: newest first). POST /wishlists/toggle { productId } answers
// 201 either way: with the new item's id when the product was added, or with a message "Removed ..." when it was taken off.
// The fields are still read from a few likely places, so a small difference in the API does not break the page.

export function wishlistProductId(item) {
  const raw = item?.productId ?? item?.product_id ?? item?.product?.id ?? item?.product?._id ?? item?.product;
  // A related product can also come as a link like "/api/shop/products/144": the id is the last part.
  const id = Number(typeof raw === "string" ? raw.split("/").pop() : raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}

export async function fetchWishlist(token, lang) {
  const answer = await customerApi("/wishlists?order=desc&per_page=100&itemsPerPage=100", { token, locale: lang });
  const items = listItems(answer);

  if (items.length === 0 && answer && !Array.isArray(answer) && !Array.isArray(answer.member)) {
    console.error("wishlist: unexpected answer. Fields:", Object.keys(answer));
  }

  return items;
}

export async function fetchWishlistIds(token, lang) {
  const items = await fetchWishlist(token, lang);
  return [...new Set(items.map(wishlistProductId).filter(Boolean))];
}

export async function toggleWishlistItem(token, productId, lang) {
  return customerApi("/wishlists/toggle", { method: "POST", body: { productId }, token, locale: lang });
}

// Did the toggle add the product (true), remove it (false), or can the answer not tell (null)?
export function toggleResult(answer) {
  if (/remov/i.test(String(answer?.message ?? ""))) return false;
  if (answer?.id != null) return true;
  return null;
}
