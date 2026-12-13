import { getLocales } from "@/lib/i18n";
import { getSiteUrl } from "@/lib/seo";
import { readdirSync } from "node:fs";
import path from "node:path";

// /robots.txt. Landing pages live at /{slug}, whose slugs are not known here, so the rule is turned around:
// everything outside the language folders is closed, and the language folders, the app's own files and
// the files of the public folder are opened again. Private pages inside a language folder are closed
// by longer rules (the longest matching rule wins).
export const dynamic = "force-dynamic";

// Pages of a language that must never appear in search results.
const PRIVATE_ROUTES = [
  "cart",
  "checkout",
  "account",
  "login",
  "register",
  "forgot-password",
  "reset-password",
  "wishlist",
  "order-success",
  "search",
  "track-order",
];

// Files and folders of the public folder (logo, icons, images ...), so they stay reachable for crawlers.
function publicEntries() {
  try {
    return readdirSync(path.join(process.cwd(), "public"), { withFileTypes: true }).map((entry) =>
      entry.isDirectory() ? `/${entry.name}/` : `/${entry.name}`,
    );
  } catch {
    return [];
  }
}

export default async function robots() {
  const codes = await getLocales();

  // "/bn", "/bn/..." and "/bn?..." are open; "/bnx" is not.
  const open = codes.flatMap((code) => [`/${code}$`, `/${code}/`, `/${code}?`]);
  // "/bn/cart", "/bn/cart/..." and "/bn/cart?..." are closed; "/bn/cart-faq" (a CMS page) is not.
  const closed = codes.flatMap((code) =>
    PRIVATE_ROUTES.flatMap((route) => [`/${code}/${route}$`, `/${code}/${route}/`, `/${code}/${route}?`]),
  );

  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/$", "/_next/", "/sitemap.xml", "/favicon.ico", "/site-icon", ...open, ...publicEntries()],
        disallow: ["/", ...closed],
      },
      // Meta's crawlers check landing pages of ads and build link previews: keep them open on purpose.
      { userAgent: ["facebookexternalhit", "Facebot"], allow: "/" },
    ],
    sitemap: `${getSiteUrl()}/sitemap.xml`,
  };
}
