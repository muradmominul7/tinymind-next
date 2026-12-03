import { bagistoList } from "./bagisto";
import { getLocales } from "./i18n";

const MAX_LIST_PAGES = 6; // how many list pages are searched at most (the API lists 10 CMS pages per page)

// First address segments that belong to the app itself (the language codes of the channel count as well).
// A link such as "/cart" in a CMS page stays as it is.
const APP_ROUTES = new Set([
  "api",
  "cart",
  "category",
  "checkout",
  "contact",
  "order-success",
  "product",
  "search",
  "track-order",
]);

// CMS pages were written for the old site, where a page lived at "/return-policy" or "/page/return-policy".
// Here a page lives at "/{lang}/return-policy", so links inside the content get the language in front.
// Some links were saved with the full address of the old site (for example the local test address),
// so those are handled as well.
const OLD_SITE = "(?:https?:\\/\\/(?:www\\.)?(?:tinymind-2\\.5\\.0\\.test|tinymind-headless\\.test|tinymind\\.com\\.bd))?";
const LINK = new RegExp(`href="${OLD_SITE}\\/(?:page\\/)?([a-z0-9-]+)\\/?"`, "gi");

function fixLinks(html, lang, codes) {
  return html.replace(LINK, (match, key) =>
    APP_ROUTES.has(key.toLowerCase()) || codes.includes(key) ? match : `href="/${lang}/${key}"`
  );
}

// The content comes from the admin panel, so it is trusted; scripts are removed anyway.
function cleanHtml(html, lang, codes) {
  return fixLinks(String(html ?? "").replace(/<script\b[\s\S]*?<\/script>/gi, ""), lang, codes);
}

// Finds one CMS page by its url key (for example "terms-conditions") in the given language.
export async function getPage(urlKey, lang) {
  if (!/^[a-z0-9-]{1,80}$/.test(urlKey)) return null;

  const codes = await getLocales();
  let previousFirst = null;

  for (let page = 1; page <= MAX_LIST_PAGES; page += 1) {
    const { items, totalPages } = await bagistoList(`/pages?page=${page}`, {
      locale: lang,
      revalidate: 300,
    });

    const found = items.find((item) => item.translation?.urlKey === urlKey);
    if (found) {
      const t = found.translation;
      return {
        title: t.pageTitle ?? "",
        html: cleanHtml(t.htmlContent, lang, codes),
        metaTitle: t.metaTitle ?? "",
        metaDescription: t.metaDescription ?? "",
      };
    }

    const firstId = items[0]?._id ?? null;
    const lastPage = !items.length || (totalPages && page >= totalPages) || firstId === previousFirst;
    if (lastPage) break;
    previousFirst = firstId;
  }

  return null;
}

// Every CMS page of a language as { id, urlKey }: the same list (and the same limit) getPage searches,
// so each address returned here really opens.
export async function listPages(lang) {
  const result = [];
  let previousFirst = null;

  for (let page = 1; page <= MAX_LIST_PAGES; page += 1) {
    const { items, totalPages } = await bagistoList(`/pages?page=${page}`, {
      locale: lang,
      revalidate: 300,
    });

    for (const item of items) {
      const urlKey = item.translation?.urlKey;
      if (urlKey && /^[a-z0-9-]{1,80}$/.test(urlKey)) {
        result.push({ id: item._id ?? item.id, urlKey });
      }
    }

    const firstId = items[0]?._id ?? null;
    const lastPage = !items.length || (totalPages && page >= totalPages) || firstId === previousFirst;
    if (lastPage) break;
    previousFirst = firstId;
  }

  return result;
}

// { bn: "/bn/return-policy", en: "/en/return-policy" }: the same CMS page in each language
// (its url key may differ between languages, the page id is what ties them together).
export async function getPagePaths(urlKey, lang) {
  const codes = await getLocales();
  const lists = await Promise.all(
    codes.map(async (code) => {
      try {
        return [code, await listPages(code)];
      } catch (error) {
        console.error("getPagePaths", code, error.message);
        return [code, []];
      }
    }),
  );

  const current = lists.find(([code]) => code === lang)?.[1].find((p) => p.urlKey === urlKey);
  if (!current) return { [lang]: `/${lang}/${urlKey}` };

  const paths = {};
  for (const [code, list] of lists) {
    const match = code === lang ? current : list.find((p) => p.id === current.id);
    if (match) paths[code] = `/${code}/${match.urlKey}`;
  }
  return paths;
}
