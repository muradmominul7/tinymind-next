import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import CategoryBrowser from "@/components/CategoryBrowser";
import ProductCard from "@/components/ProductCard";
import { bagistoList } from "@/lib/bagisto";
import { getCategory } from "@/lib/categories";
import { formatNumber } from "@/lib/format";
import { getDictionary, isLocale } from "@/lib/i18n";
import { forPage, sameRouteAlternates } from "@/lib/seo";

// Shop page: every product of the store at /{lang}/shop (no category chosen).
// Sorting, page size, grid/list view, filters and paging work the same way as on the category page.
// The page title (t.shop.title) is a Bagisto text: lang/<bn|en>/shop-page.php in tinymind-headless.

// The first value of each list is the default and is left out of the URL.
const SORTS = ["created_at-desc", "created_at-asc", "price-asc", "price-desc"];
const PER_PAGE = [24, 36, 48]; // the API allows at most 50
// Attribute filters shown in the sidebar (attribute codes).
const FILTER_CODES = ["brand", "age_group"];
// Bagisto's top "Root" category holds every other category. Its filterable attributes and highest price
// give the sidebar its choices. If it has none, the sidebar is simply not offered.
const ROOT_CATEGORY_ID = 1;

const ID_LIST = /^\d+(,\d+)*$/;
const OPEN_ENDED_MAX = 100000000;

export async function generateMetadata({ params, searchParams }) {
  const { lang } = await params;
  if (!(await isLocale(lang))) return {};

  const t = await getDictionary(lang);
  const title = t.shop?.title; // from Bagisto (config/tinymind_texts.php: shop.title)
  const query = await searchParams;
  const page = Math.max(1, Number.parseInt(query?.page, 10) || 1);

  // Sort, page size, view and filters are not part of the canonical address; only the page number is.
  return {
    title: title ? `${title} | ${t.site.name}` : t.site.name,
    alternates: forPage(await sameRouteAlternates(lang, "/shop"), page),
  };
}

export default async function ShopPage({ params, searchParams }) {
  const { lang } = await params;
  if (!(await isLocale(lang))) notFound();

  const t = await getDictionary(lang);
  const query = await searchParams;
  const page = Math.max(1, Number.parseInt(query?.page, 10) || 1);
  const sort = SORTS.includes(query?.sort) ? query.sort : SORTS[0];
  const perPage = PER_PAGE.includes(Number(query?.per_page)) ? Number(query.per_page) : PER_PAGE[0];
  const view = query?.view === "list" ? "list" : "grid";

  // Sidebar choices come from the Root category; a failure here only hides the sidebar.
  let root = null;
  try {
    root = await getCategory(ROOT_CATEGORY_ID, lang);
  } catch (error) {
    console.error("ShopPage: could not load filters", error);
  }

  const groups = (root?.filterableAttributes ?? [])
    .filter((a) => FILTER_CODES.includes(a.code) && a.options?.length)
    .map((a) => ({
      code: a.code,
      name: a.translation?.name ?? a.adminName,
      options: a.options.map((o) => ({
        id: o.id,
        label: o.translation?.label ?? o.translation?.name ?? o.adminName ?? o.label ?? o.name ?? String(o.id),
      })),
    }));
  const maxPrice = Math.ceil(Number(root?.maxPrice) || 0);
  const priceRange = maxPrice > 0 ? { min: 0, max: maxPrice } : null;
  const filters = groups.length || priceRange ? { groups, price: priceRange } : null;

  // Filters chosen in the URL (validated before they reach the API).
  const active = {};
  for (const g of groups) {
    const v = query?.[g.code];
    if (typeof v === "string" && ID_LIST.test(v)) active[g.code] = v;
  }
  const priceMatch = /^(\d+),(\d+)$/.exec(typeof query?.price === "string" ? query.price : "");
  const priceActive =
    priceRange && priceMatch && Number(priceMatch[1]) <= Number(priceMatch[2])
      ? [Number(priceMatch[1]), Number(priceMatch[2])]
      : null;
  const hasFilters = Object.keys(active).length > 0 || Boolean(priceActive);

  let apiQuery = `/products?per_page=${perPage}&page=${page}&sort=${sort}`;
  for (const [code, value] of Object.entries(active)) apiQuery += `&${code}=${value}`;
  // The API compares the price filter with the regular price (before any discount), so the top end of the
  // slider is sent as "no upper limit" and a discounted product is not hidden by its own sale price.
  if (priceActive) {
    const [lo, hi] = priceActive;
    apiQuery += `&price=${lo},${hi >= priceRange.max ? OPEN_ENDED_MAX : hi}`;
  }

  const { items, totalPages } = await bagistoList(apiQuery, { locale: lang });

  const base = `/${lang}/shop`;
  const pages = totalPages || 1;

  // Page links keep the chosen sort, page size, view and filters.
  const pageHref = (n) => {
    const q = new URLSearchParams();
    if (n > 1) q.set("page", String(n));
    if (sort !== SORTS[0]) q.set("sort", sort);
    if (perPage !== PER_PAGE[0]) q.set("per_page", String(perPage));
    if (view === "list") q.set("view", "list");
    for (const [code, value] of Object.entries(active)) q.set(code, value);
    if (priceActive) q.set("price", priceActive.join(","));
    const s = q.toString();
    return s ? `${base}?${s}` : base;
  };

  const sortOptions = SORTS.map((value) => ({ value, label: t.category.sortOptions[value] }));

  return (
    <section>
      <h1 className="mb-6 text-2xl font-bold text-heading md:text-3xl">{t.shop?.title}</h1>

      <Suspense fallback={null}>
        <CategoryBrowser
          lang={lang}
          labels={t.category}
          toolbar={{ sort, perPage, view, sortOptions, perPageOptions: PER_PAGE }}
          filters={filters}
          defaultOpen={hasFilters}
        >
          {items.length ? (
            <ul
              className={
                view === "list"
                  ? "grid grid-cols-1 gap-4"
                  : "grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4"
              }
            >
              {items.map((p) => (
                <ProductCard key={p.id} product={p} lang={lang} t={t} variant={view} />
              ))}
            </ul>
          ) : (
            <p>{hasFilters ? t.category.noResults : t.category.empty}</p>
          )}

          {pages > 1 && (
            <nav className="mt-8 flex items-center justify-center gap-4 text-sm font-semibold">
              {page > 1 && (
                <Link href={pageHref(page - 1)} className="rounded-full bg-secondary px-4 py-2 text-brand">
                  {t.category.prev}
                </Link>
              )}
              <span>
                {t.category.page} {formatNumber(page, lang)} / {formatNumber(pages, lang)}
              </span>
              {page < pages && (
                <Link href={pageHref(page + 1)} className="rounded-full bg-secondary px-4 py-2 text-brand">
                  {t.category.next}
                </Link>
              )}
            </nav>
          )}
        </CategoryBrowser>
      </Suspense>
    </section>
  );
}
