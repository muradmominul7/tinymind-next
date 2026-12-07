import { bagistoFetch } from "./bagisto";
import { getLocales } from "./i18n";

function asList(json) {
  return Array.isArray(json) ? json : json?.member || [];
}

// The order follows the Position column in Bagisto admin (Catalog > Categories); _lft only breaks ties.
// Top-level categories for the header (the hidden "Root" category is skipped).
// Uses the nested-set numbers (_lft/_rgt) so sub-categories never show up in the top row.
export async function getTopCategories(lang) {
  const all = asList(
    await bagistoFetch("/categories?per_page=60", { locale: lang }),
  );
  const usable = all.filter((c) => c.status && c.id !== 1);

  return usable
    .filter(
      (c) =>
        !usable.some(
          (d) => d.id !== c.id && d._lft < c._lft && c._rgt < d._rgt,
        ),
    )
    .sort((a, b) => a.position - b.position || a._lft - b._lft)
    .map((c) => ({
      id: c.id,
      name: c.translation?.name ?? "",
      slug: c.translation?.slug ?? "",
    }))
    .filter((c) => c.name);
}

// All usable categories (the hidden "Root" one is skipped), as the API returns them.
async function loadUsableCategories(lang) {
  const all = asList(await bagistoFetch("/categories?per_page=60", { locale: lang }));
  return all.filter((c) => c.status && c.id !== 1);
}

const byPosition = (a, b) => a.position - b.position || a._lft - b._lft;
const brief = (c) => ({ id: c.id, name: c.translation?.name ?? "", slug: c.translation?.slug ?? "" });

// The nearest category that contains `c` (nested-set numbers _lft/_rgt), or null for a top-level category.
function parentOf(c, usable) {
  let best = null;
  for (const d of usable) {
    if (d.id !== c.id && d._lft < c._lft && c._rgt < d._rgt && (!best || d._lft > best._lft)) best = d;
  }
  return best;
}

// Every category in a tree: [{ id, name, slug, children: [...] }], in the order of the Position column in the admin.
// Used by the phone menu to show sub-categories.
export async function getCategoryTree(lang) {
  const usable = await loadUsableCategories(lang);
  const nodes = new Map(usable.map((c) => [c.id, { ...brief(c), children: [] }]));
  const roots = [];

  for (const c of [...usable].sort(byPosition)) {
    const parent = parentOf(c, usable);
    (parent ? nodes.get(parent.id).children : roots).push(nodes.get(c.id));
  }

  const clean = (list) => list.filter((n) => n.name).map((n) => ({ ...n, children: clean(n.children) }));
  return clean(roots);
}

// The categories above one category, from the top down: [{ id, name, slug }]. Used by the breadcrumb.
export async function getCategoryTrail(category, lang) {
  const usable = await loadUsableCategories(lang);
  const self = usable.find((c) => c.id === category.id) ?? category;
  if (!Number.isFinite(self._lft) || !Number.isFinite(self._rgt)) return [];

  return usable
    .filter((d) => d.id !== self.id && d._lft < self._lft && self._rgt < d._rgt)
    .sort((a, b) => a._lft - b._lft)
    .map(brief)
    .filter((c) => c.name);
}

export async function getCategory(id, lang) {
  try {
    const category = await bagistoFetch(`/categories/${id}`, { locale: lang });
    return category && category.status ? category : null;
  } catch (error) {
    if (error.status === 404) return null;
    throw error;
  }
}

// Category links are "/{lang}/category/{id}-{slug}". The id decides the page,
// the slug is only for readable URLs, so switching language never breaks the link.
export function categoryHref(lang, category) {
  return `/${lang}/category/${category.id}${category.slug ? `-${category.slug}` : ""}`;
}

// The one address of a category in a language, for canonical, hreflang and the sitemap:
// "/{lang}/category/{id}-{slug}", percent-encoded (a slug may be Bengali). Takes a category from the API
// (slug in translation) or from getTopCategories (slug on the object).
export function categoryCanonicalPath(lang, category) {
  const slug = category.slug ?? category.translation?.slug;
  const segment = slug ? `${category.id}-${slug}` : String(category.id);
  return `/${lang}/category/${encodeURIComponent(segment)}`;
}

// { bn: "/bn/category/...", en: "/en/category/..." } for the languages in which the category exists.
// A language whose answer fails is left out.
export async function getCategoryPaths(category, lang) {
  const codes = await getLocales();
  const found = await Promise.all(
    codes.map(async (code) => {
      try {
        return [code, code === lang ? category : await getCategory(category.id, code)];
      } catch (error) {
        console.error("getCategoryPaths", code, error.message);
        return [code, null];
      }
    }),
  );

  return Object.fromEntries(
    found
      .filter(([, c]) => c?.translation?.name)
      .map(([code, c]) => [code, categoryCanonicalPath(code, c)]),
  );
}
