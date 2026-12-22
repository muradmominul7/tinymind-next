import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import CategoryBrowser from "@/components/CategoryBrowser";
import ProductCard from "@/components/ProductCard";
import SearchMiss from "@/components/SearchMiss";
import SearchTrack from "@/components/SearchTrack";
import { bagistoList } from "@/lib/bagisto";
import { getCategory } from "@/lib/categories";
import { formatNumber } from "@/lib/format";
import { getDictionary, isLocale } from "@/lib/i18n";

// Sort, page size, grid/list view and filters work the same way as on the shop page.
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

export async function generateMetadata({ params }) {
  const { lang } = await params;
  if (!(await isLocale(lang))) return {};
  const t = await getDictionary(lang);

  return { title: `${t.search.title} | ${t.site.name}`, robots: { index: false } };
}

export default async function SearchPage({ params, searchParams }) {
  const { lang } = await params;
  if (!(await isLocale(lang))) notFound();

  const t = await getDictionary(lang);
  const query = await searchParams;
  const q = (typeof query?.q === "string" ? query.q : "").trim().slice(0, 100);
  const page = Math.max(1, Number.parseInt(query?.page, 10) || 1);
  const sort = SORTS.includes(query?.sort) ? query.sort : SORTS[0];
  const perPage = PER_PAGE.includes(Number(query?.per_page)) ? Number(query.per_page) : PER_PAGE[0];
  const view = query?.view === "list" ? "list" : "grid";

  // Sidebar choices come from the Root category; a failure here only hides the sidebar.
  let root = null;
  if (q) {
    try {
      root = await getCategory(ROOT_CATEGORY_ID, lang);
    } catch (error) {
      console.error("SearchPage: could not load filters", error);
    }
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

  let items = [];
  let pages = 1;
  if (q) {
    // The default sort is not sent, so the order the search gave before stays until the visitor picks another.
    let apiQuery = `/products?query=${encodeURIComponent(q)}&per_page=${perPage}&page=${page}`;
    if (sort !== SORTS[0]) apiQuery += `&sort=${sort}`;
    for (const [code, value] of Object.entries(active)) apiQuery += `&${code}=${value}`;
    // The API compares the price filter with the regular price (before any discount), so the top end of the
    // slider is sent as "no upper limit" and a discounted product is not hidden by its own sale price.
    if (priceActive) {
      const [lo, hi] = priceActive;
      apiQuery += `&price=${lo},${hi >= priceRange.max ? OPEN_ENDED_MAX : hi}`;
    }

    const result = await bagistoList(apiQuery, { locale: lang });
    items = result.items;
    pages = result.totalPages || 1;
  }

  const base = `/${lang}/search`;

  // Page links keep the search words, sort, page size, view and filters.
  const pageHref = (n) => {
    const params = new URLSearchParams();
    params.set("q", q);
    if (n > 1) params.set("page", String(n));
    if (sort !== SORTS[0]) params.set("sort", sort);
    if (perPage !== PER_PAGE[0]) params.set("per_page", String(perPage));
    if (view === "list") params.set("view", "list");
    for (const [code, value] of Object.entries(active)) params.set(code, value);
    if (priceActive) params.set("price", priceActive.join(","));
    return `${base}?${params.toString()}`;
  };

  const sortOptions = SORTS.map((value) => ({ value, label: t.category.sortOptions[value] }));

  return (
    <section>
      <h1 className="mb-6 text-2xl font-bold text-heading md:text-3xl">
        {q ? `${t.search.resultsFor}: ${q}` : t.search.title}
      </h1>

      {q && <SearchTrack query={q} />}
      {q && !items.length && !hasFilters && page === 1 && <SearchMiss query={q} lang={lang} />}

      {!q ? (
        <p>{t.search.prompt}</p>
      ) : (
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
              <p>{hasFilters ? t.category.noResults : t.search.empty}</p>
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
      )}
    </section>
  );
}
