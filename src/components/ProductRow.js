import ProductCard from "@/components/ProductCard";
import { getSectionProducts } from "@/lib/home";
import Link from "next/link";

// A row of products (admin: Product Carousel). The title is the one the shop owner wrote for the
// visitor's language; which products appear (new, featured, a category, how many, the sort) is
// decided by the filters of that section in the admin.
export default async function ProductRow({ section, lang, t }) {
  const products = await getSectionProducts(section.ids, lang);
  if (!products.length) return null;

  return (
    <section>
      {(section.title || t.home?.viewAll) && (
        <div className="mb-4 flex items-end justify-between gap-3">
          {section.title && (
            <h2 className="text-xl font-bold text-heading md:text-2xl">{section.title}</h2>
          )}
          {t.home?.viewAll && (
            <Link
              href={`/${lang}/shop`}
              className="shrink-0 text-sm font-semibold text-brand hover:underline"
            >
              {t.home.viewAll}
            </Link>
          )}
        </div>
      )}

      <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
        {products.map((product) => (
          <ProductCard key={product.id} product={product} lang={lang} t={t} />
        ))}
      </ul>
    </section>
  );
}
