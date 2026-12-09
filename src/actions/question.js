"use server";

import { revalidatePath } from "next/cache";
import { getCustomerToken } from "@/lib/customer";
import { isLocale } from "@/lib/i18n";

const clean = (value, max) => String(value ?? "").trim().slice(0, max);

// Sends a question about a product to tinymind-headless (POST /api/tinymind/product-questions).
// Only this server may call it: it sends QUESTION_API_TOKEN, which the browser never sees.
// A signed-in customer is recorded under the account's name, so no name is needed then.
// Returns only a code, the form shows the text of the visitor's language:
// "submitted" | "invalid" | "failed"
export async function submitQuestion({ lang, productId, name, question, website }) {
  if (!(await isLocale(lang))) return { status: "failed" };

  // "website" is a hidden field that only bots fill in. They are told it worked, nothing is saved.
  if (website) return { status: "submitted" };

  const baseUrl = process.env.BAGISTO_URL;
  const apiToken = process.env.QUESTION_API_TOKEN;

  if (!baseUrl || !apiToken) {
    console.error("submitQuestion: BAGISTO_URL or QUESTION_API_TOKEN is missing");
    return { status: "failed" };
  }

  const token = await getCustomerToken();
  const id = Number.parseInt(productId, 10);
  const data = {
    product_id: id,
    name: clean(name, 80),
    question: clean(question, 1000),
  };

  if (!(id > 0) || data.question.length < 3) return { status: "invalid" };

  try {
    const res = await fetch(`${baseUrl}/api/tinymind/product-questions`, {
      method: "POST",
      cache: "no-store",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        "X-Question-Token": apiToken,
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(data),
    });

    if (res.status === 422) return { status: "invalid" };

    if (!res.ok) {
      console.error("submitQuestion failed", res.status);
      return { status: "failed" };
    }

    // The question list of the product page is kept for a minute; the new question must show at once.
    revalidatePath("/[lang]/product/[slug]", "page");

    return { status: "submitted" };
  } catch (error) {
    console.error("submitQuestion failed", error.message);
    return { status: "failed" };
  }
}
