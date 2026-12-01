// The home page sections that the shop owner builds in the Bagisto admin (Appearance).
// Fetched on the server from tinymind-headless; Next.js reuses the answer for REVALIDATE_SECONDS,
// so a change made in the admin shows up on the storefront within about a minute or two.
import { bagistoFetch } from "@/lib/bagisto";

const BASE_URL = process.env.BAGISTO_URL;
const REVALIDATE_SECONDS = 60;

// Returns the list of sections in admin order: [{ id, type, ... }]. An empty list when the backend
// cannot be reached or nothing is published, so the caller can fall back to the plain product grid.
export async function getHomeSections(lang) {
  if (!BASE_URL) return [];

  try {
    const res = await fetch(`${BASE_URL}/api/tinymind/home?lang=${encodeURIComponent(lang)}`, {
      headers: { Accept: "application/json" },
      next: { revalidate: REVALIDATE_SECONDS },
    });
    if (!res.ok) return [];
    const json = await res.json();
    return Array.isArray(json?.sections) ? json.sections : [];
  } catch (error) {
    console.error("getHomeSections failed", error.message);
    return [];
  }
}

// The products of one product row, loaded by id in the order the backend chose.
// A product that cannot be loaded is left out; the rest still show.
export async function getSectionProducts(ids, lang) {
  const list = Array.isArray(ids) ? ids : [];

  const products = await Promise.all(
    list.map(async (id) => {
      try {
        return await bagistoFetch(`/products/${id}`, {
          locale: lang,
          revalidate: REVALIDATE_SECONDS,
        });
      } catch (error) {
        console.error(`getSectionProducts: product ${id} failed`, error.message);
        return null;
      }
    })
  );

  return products.filter((product) => product && product.id);
}
