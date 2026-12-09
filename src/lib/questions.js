// Questions and answers of a product page (tinymind-headless: GET /api/tinymind/product-questions/{id}).
// The shop owner answers them in the Bagisto admin (Product Questions). Next.js reuses the answer for a minute;
// a new question is shown at once because the question form refreshes the page.

const BASE_URL = process.env.BAGISTO_URL;

// [{ id, name, question, answer, createdAt, answeredAt }], newest first. [] when the backend cannot be reached.
export async function getQuestions(productId) {
  if (!BASE_URL) return [];

  try {
    const res = await fetch(`${BASE_URL}/api/tinymind/product-questions/${productId}`, {
      headers: { Accept: "application/json" },
      next: { revalidate: 60 },
    });
    if (!res.ok) return [];

    const json = await res.json();
    return Array.isArray(json) ? json : [];
  } catch (error) {
    console.error("getQuestions failed", error.message);
    return [];
  }
}
