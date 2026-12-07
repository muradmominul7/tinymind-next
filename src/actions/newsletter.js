"use server";

import { tinymindPost } from "@/lib/customer";
import { isLocale } from "@/lib/i18n";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Sends the e-mail of the footer newsletter box to tinymind-headless (POST /api/tinymind/newsletter).
// Returns only a code, the box shows the text of the visitor's language:
// "subscribed" | "already" | "invalid" | "failed"
export async function subscribeNewsletter({ lang, email, website }) {
  if (!(await isLocale(lang))) return { status: "failed" };

  // "website" is a hidden field that only bots fill in. They are told it worked, nothing is saved.
  if (website) return { status: "subscribed" };

  const clean = String(email ?? "").trim().toLowerCase().slice(0, 150);
  if (!EMAIL.test(clean)) return { status: "invalid" };

  try {
    const answer = await tinymindPost("/newsletter", { email: clean });
    return { status: answer?.status === "already" ? "already" : "subscribed" };
  } catch (error) {
    if (error.status === 422) return { status: "invalid" };

    console.error("subscribeNewsletter failed", error.status ?? "", error.message);
    return { status: "failed" };
  }
}
