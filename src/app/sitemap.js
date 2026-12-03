import { bagistoList } from "@/lib/bagisto";
import { categoryCanonicalPath } from "@/lib/categories";
import { getLocaleSettings } from "@/lib/i18n";
import { listPages } from "@/lib/pages";
import { productCanonicalPath } from "@/lib/product";
import { getSiteUrl, hreflang } from "@/lib/seo";

// /sitemap.xml: home, shop, categories, CMS pages and products of every language, each address with its
// hreflang alternates. Landing pages, checkout, cart, account, login, order-success and thank-you are not listed.
// Built on each request (the Bagisto answers behind it are cached for REVALIDATE seconds), so a build does not
// need the backend. If Bagisto fails, the request fails (a crawler tries again) instead of publishing a
// half-empty sitemap.
export const dynamic = "force-dynamic";

const PER_PAGE = 50; // the API allows at most 50
const MAX_LIST_PAGES = 400; // a safety stop: 400 x 50 = 20,000 items of one kind and language
const MAX_URLS = 50000; // the limit of one sitemap file
const REVALIDATE = 600;

// Every item of a Bagisto list endpoint, page by page.
async function listAll(path, lang) {
  const all = [];
  let previousFirst = null;

  for (let page = 1; page <= MAX_LIST_PAGES; page += 1) {
    const { items, totalPages } = await bagistoList(`${path}?per_page=${PER_PAGE}&page=${page}`, {
      locale: lang,
      revalidate: REVALIDATE,
    });
    all.push(...items);

    const firstId = items[0]?.id ?? items[0]?._id ?? null;
    const last =
      !items.length ||
      (totalPages ? page >= totalPages : items.length < PER_PAGE) ||
      (firstId !== null && firstId === previousFirst); // the API ignored "page": stop, do not loop
    if (last) break;
    previousFirst = firstId;
  }

  return all;
}

// Joins the same item across languages: [{ bn: "/bn/...", en: "/en/..." }, ...] (one object per item).
async function joinByLocale(codes, load, toPath) {
  const lists = await Promise.all(codes.map(async (code) => [code, await load(code)]));
  const groups = new Map();

  for (const [code, items] of lists) {
    for (const item of items) {
      const path = toPath(code, item);
      if (!path) continue;
      const key = item.id ?? item._id;
      groups.set(key, { ...groups.get(key), [code]: path });
    }
  }

  return [...groups.values()];
}

export default async function sitemap() {
  const { locales, defaultLocale } = await getLocaleSettings();
  const codes = locales.map((l) => l.code);
  const base = getSiteUrl();
  const abs = (path) => `${base}${path}`;

  const [categories, pages, products] = await Promise.all([
    joinByLocale(
      codes,
      async (code) => (await listAll("/categories", code)).filter((c) => c.status && c.id !== 1),
      (code, category) => (category.translation?.name ? categoryCanonicalPath(code, category) : null),
    ),
    joinByLocale(
      codes,
      (code) => listPages(code),
      (code, page) => `/${code}/${page.urlKey}`,
    ),
    joinByLocale(
      codes,
      (code) => listAll("/products", code),
      (code, product) => (product.urlKey ? productCanonicalPath(code, product) : null),
    ),
  ]);

  const groups = [
    Object.fromEntries(codes.map((code) => [code, `/${code}`])),
    Object.fromEntries(codes.map((code) => [code, `/${code}/shop`])),
    ...categories,
    ...pages,
    ...products,
  ];

  const seen = new Set();
  const entries = [];

  for (const paths of groups) {
    const available = Object.keys(paths);
    const languages = {};
    for (const code of available) languages[hreflang(code)] = abs(paths[code]);
    const fallback = paths[defaultLocale] ?? paths[available[0]];
    if (fallback) languages["x-default"] = abs(fallback);

    for (const code of available) {
      const url = abs(paths[code]);
      if (seen.has(url)) continue;
      seen.add(url);
      entries.push({ url, alternates: { languages } });
    }
  }

  if (entries.length > MAX_URLS) {
    console.error(
      `sitemap: ${entries.length} addresses, the limit of one sitemap file is ${MAX_URLS}. ` +
        "The rest was cut off. Split the sitemap with generateSitemaps.",
    );
    return entries.slice(0, MAX_URLS);
  }

  return entries;
}
