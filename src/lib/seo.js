// Helpers for canonical and hreflang links, and the public address of this site.
import { getLocaleSettings } from "./i18n";

const FALLBACK_SITE_URL = "http://localhost:3000";
let warned = false;

// The public address of the storefront, for example https://tinymind.com.bd (set SITE_URL in .env.local).
// Only the origin is used: no path, no trailing slash.
export function getSiteUrl() {
  try {
    const url = new URL(String(process.env.SITE_URL ?? "").trim());
    if (url.protocol !== "http:" && url.protocol !== "https:") throw new Error("bad protocol");
    return url.origin;
  } catch {
    if (!warned) {
      warned = true;
      console.error(`SITE_URL is missing or invalid in .env.local, using ${FALLBACK_SITE_URL}`);
    }
    return FALLBACK_SITE_URL;
  }
}

// hreflang uses "-" where Bagisto's locale code may use "_" (en_US -> en-US).
export function hreflang(code) {
  return String(code).replace("_", "-");
}

// pathsByLocale: { bn: "/bn/shop", en: "/en/shop" } (only the languages in which the page exists).
// Returns the "alternates" object for Next.js metadata: canonical, hreflang for each language, x-default.
export async function buildAlternates(pathsByLocale, currentLang) {
  const { defaultLocale, locales } = await getLocaleSettings();
  const codes = locales.map((l) => l.code).filter((code) => pathsByLocale[code]);

  const languages = {};
  for (const code of codes) languages[hreflang(code)] = pathsByLocale[code];

  const fallback = pathsByLocale[defaultLocale] ?? pathsByLocale[codes[0]];
  if (fallback) languages["x-default"] = fallback;

  return { canonical: pathsByLocale[currentLang], languages };
}

// For a page whose address differs between languages only by the language code: "/{lang}" + suffix.
export async function sameRouteAlternates(lang, suffix = "") {
  const { locales } = await getLocaleSettings();
  const paths = Object.fromEntries(locales.map((l) => [l.code, `/${l.code}${suffix}`]));
  return buildAlternates(paths, lang);
}

// Paged lists: page 2, 3, ... point to themselves and carry no hreflang (only page 1 does).
export function forPage(alternates, page) {
  return page > 1 ? { canonical: `${alternates.canonical}?page=${page}` } : alternates;
}
