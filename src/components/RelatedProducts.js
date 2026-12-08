import ProductCard from "@/components/ProductCard";
import { getSectionProducts } from "@/lib/home";

const LIMIT = 8;

// The ids come from tinymind-headless (GET /api/tinymind/related-products/{id}): the products chosen as
// "Related Products" in the admin first, then products of the same categories. A failure gives no row.
async function getRelatedIds(productId, lang) {
  const base = process.env.BAGISTO_URL;
  if (!base) return [];

  try {
    const res = await fetch(
      `${base}/api/tinymind/related-products/${productId}?lang=${encodeURIComponent(lang)}&limit=${LIMIT}`,
      { headers: { Accept: "application/json" }, next: { revalidate: 60 } }
    );
    if (!res.ok) return [];

    const json = await res.json();
    return Array.isArray(json?.ids) ? json.ids.slice(0, LIMIT) : [];
  } catch (error) {
    console.error("RelatedProducts: ids failed", error.message);
    return [];
  }
}

// "You may also like" row under the tabs of the product page.
export default async function RelatedProducts({ productId, lang, t }) {
  const ids = await getRelatedIds(productId, lang);
  if (!ids.length) return null;

  const products = (await getSectionProducts(ids, lang)).filter((p) => p.status !== false);
  if (!products.length) return null;

  return (
    <section className="mt-12">
      <h2 className="mb-4 text-xl font-bold text-heading md:text-2xl">{t.product.related}</h2>
      <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
        {products.map((p) => (
          <ProductCard key={p.id} product={p} lang={lang} t={t} />
        ))}
      </ul>
    </section>
  );
}
