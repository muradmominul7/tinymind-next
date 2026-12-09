"use server";

import { revalidatePath } from "next/cache";
import { loadOwnProfile, profileName } from "@/lib/account";
import { customerApi, getCustomerToken } from "@/lib/customer";
import { isLocale } from "@/lib/i18n";

const clean = (value, max) => String(value ?? "").trim().slice(0, max);

// Sends a product review to Bagisto (POST /api/shop/reviews).
// The review rules are decided on the backend (tinymind-headless, ProductQuestion package):
//   - signed-in customer: published at once, under the customer's own name;
//   - visitor who is not signed in: "pending" until the admin approves it (Customers > Reviews).
// Returns only a code, the form shows the text of the visitor's language:
// "published" | "submitted" (waits for approval) | "invalid" | "loginRequired" | "failed"
export async function submitReview({ lang, productId, name, rating, title, comment, website }) {
  if (!(await isLocale(lang))) return { status: "failed" };

  // "website" is a hidden field that only bots fill in. They are told it worked, nothing is saved.
  if (website) return { status: "submitted" };

  const token = await getCustomerToken();

  // A signed-in customer's name comes from the account, not from the form.
  let ownName = "";
  if (token) {
    try {
      const { profile } = await loadOwnProfile(token, lang);
      ownName = clean(profileName(profile), 80);
    } catch {
      ownName = "";
    }
  }

  const id = Number.parseInt(productId, 10);
  const stars = Number.parseInt(rating, 10);
  const data = {
    product_id: id,
    name: ownName || clean(name, 80),
    title: clean(title, 120),
    comment: clean(comment, 2000),
    rating: stars,
  };

  if (!(id > 0) || !(stars >= 1 && stars <= 5) || !data.name || !data.title || !data.comment) {
    return { status: "invalid" };
  }

  try {
    const answer = await customerApi("/reviews", { method: "POST", body: data, token: token ?? undefined, locale: lang });
    const published = answer?.status === "approved";

    // The product page keeps its reviews for a minute; a published review must show at once.
    if (published) revalidatePath("/[lang]/product/[slug]", "page");

    return { status: published ? "published" : "submitted" };
  } catch (error) {
    // The shop may allow reviews from signed-in customers only (Configuration > Catalog > Products > Review).
    if (error.status === 401 || error.status === 403) return { status: "loginRequired" };
    if (error.status === 400 || error.status === 422) return { status: "invalid" };

    console.error("submitReview failed", error.status ?? "", error.message, error.detail ?? "");
    return { status: "failed" };
  }
}
