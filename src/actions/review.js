"use server";

import { customerApi, getCustomerToken } from "@/lib/customer";
import { isLocale } from "@/lib/i18n";

const clean = (value, max) => String(value ?? "").trim().slice(0, max);

// Sends a product review to Bagisto (POST /api/shop/reviews). A signed-in customer's review is linked to the
// account. The shop keeps a new review as "pending" until it is approved in the admin (Customers > Reviews),
// so it does not show on the product page at once.
// Returns only a code, the form shows the text of the visitor's language:
// "submitted" | "invalid" | "loginRequired" | "failed"
export async function submitReview({ lang, productId, name, rating, title, comment, website }) {
  if (!(await isLocale(lang))) return { status: "failed" };

  // "website" is a hidden field that only bots fill in. They are told it worked, nothing is saved.
  if (website) return { status: "submitted" };

  const id = Number.parseInt(productId, 10);
  const stars = Number.parseInt(rating, 10);
  const data = {
    product_id: id,
    name: clean(name, 80),
    title: clean(title, 120),
    comment: clean(comment, 2000),
    rating: stars,
  };

  if (!(id > 0) || !(stars >= 1 && stars <= 5) || !data.name || !data.title || !data.comment) {
    return { status: "invalid" };
  }

  const token = await getCustomerToken();

  try {
    await customerApi("/reviews", { method: "POST", body: data, token: token ?? undefined, locale: lang });
    return { status: "submitted" };
  } catch (error) {
    // The shop may allow reviews from signed-in customers only (Configuration > Catalog > Products > Review).
    if (error.status === 401 || error.status === 403) return { status: "loginRequired" };
    if (error.status === 400 || error.status === 422) return { status: "invalid" };

    console.error("submitReview failed", error.status ?? "", error.message, error.detail ?? "");
    return { status: "failed" };
  }
}
