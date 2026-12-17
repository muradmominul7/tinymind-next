import CartWidget from "@/components/CartWidget";
import CheckoutHeader from "@/components/CheckoutHeader";
import ContactWidget from "@/components/ContactWidget";
import Footer from "@/components/Footer";
import FooterGate from "@/components/FooterGate";
import Header from "@/components/Header";
import HeaderGate from "@/components/HeaderGate";
import SiteTracking from "@/components/SiteTracking";
import SocialProof from "@/components/SocialProof";
import { getContactWidget } from "@/lib/contact-widget";
import {
  getDictionary,
  getLocales,
  getLocaleSettings,
  isLocale,
} from "@/lib/i18n";
import { fontVariables } from "@/lib/fonts";
import { getLandingPage } from "@/lib/landing";
import { getSiteUrl } from "@/lib/seo";
import { getSiteIcons } from "@/lib/site-content";
import { getSocialProofTexts } from "@/lib/social-proof";
import "../globals.css";

export async function generateStaticParams() {
  return (await getLocales()).map((lang) => ({ lang }));
}

// Colour of the phone browser's address bar (same as the brand colour in globals.css).
export const viewport = { themeColor: "#07335a" };

export async function generateMetadata({ params }) {
  const { lang } = await params;
  // Relative addresses in the metadata (canonical, hreflang, images) are resolved against the public site address.
  const metadataBase = new URL(getSiteUrl());
  // The tab icon is the favicon uploaded in the Bagisto admin; it is the same for every page and language.
  const icons = await getSiteIcons();
  if (!(await isLocale(lang))) return { metadataBase, icons };
  const t = await getDictionary(lang);

  return {
    metadataBase,
    icons,
    title: t.site.title,
    description: t.site.description,
  };
}

export default async function RootLayout({ children, params }) {
  const { lang } = await params;

  if (!(await isLocale(lang))) {
    // /{slug} is not a language: it may be a landing page (built in Bagisto admin > Landing Pages).
    // A landing page has its own bare layout, without header, footer, cart or contact widget.
    const landing = await getLandingPage(lang);

    // Neither a language nor a landing page: the page below answers with notFound() (every page of this folder
    // checks the language), so the visitor gets the 404 status and the not-found page. It is shown in a bare layout,
    // because there is no language to build a header and footer from. (notFound() thrown here in the layout
    // would not reach global-not-found.js, it ends in Next.js's plain default 404.)
    if (!landing) {
      const { defaultLocale } = await getLocaleSettings();

      return (
        <html lang={defaultLocale} className={fontVariables}>
          <body className="min-h-screen bg-page text-body antialiased">
            <main className="flex min-h-screen items-center justify-center">{children}</main>
          </body>
        </html>
      );
    }

    return (
      <html
        lang={landing.locale}
        className={fontVariables}
      >
        <head>
          {/* The page content comes from the admin editor and uses Tailwind classes, so the Tailwind script
              is loaded here (render-blocking on purpose: the page must not flash unstyled). Same as the old page. */}
          {/* eslint-disable-next-line @next/next/no-sync-scripts */}
          <script src="https://cdn.tailwindcss.com" />
          {/* The CDN has its own default fonts (system fonts) and its base styles beat the site's. Giving it the site's
              font stacks (the same as --font-sans and --font-display in globals.css) makes the landing page
              use the same fonts as the rest of the site, also for the font-sans and font-display classes in the content. */}
          <script
            dangerouslySetInnerHTML={{
              __html:
                "tailwind.config={theme:{extend:{fontFamily:{" +
                "sans:['var(--font-inter)','var(--font-hind)','ui-sans-serif','system-ui','sans-serif']," +
                "display:['var(--font-baloo)','var(--font-hind)','ui-sans-serif','system-ui','sans-serif']}}}};",
            }}
          />
        </head>
        <body className="min-h-screen antialiased">{children}</body>
      </html>
    );
  }

  const t = await getDictionary(lang);
  const { locales } = await getLocaleSettings();
  const contact = await getContactWidget(lang);
  const socialProof = await getSocialProofTexts(lang);
  const direction = locales.find((l) => l.code === lang)?.direction ?? "ltr";

  return (
    <html
      lang={lang}
      dir={direction}
      className={fontVariables}
    >
      <body className="min-h-screen bg-page text-body antialiased">
        <SiteTracking />
        <HeaderGate minimal={<CheckoutHeader lang={lang} name={t.site.name} />}>
          <Header lang={lang} t={t} />
        </HeaderGate>
        <main className="mx-auto w-full max-w-site px-4 py-6">{children}</main>
        <FooterGate>
          <Footer lang={lang} t={t} />
        </FooterGate>
        <CartWidget
          lang={lang}
          labels={{
            cart: t.header.cart,
            title: t.cart.drawerTitle,
            close: t.cart.close,
            items: t.cart.items,
            empty: t.cart.empty,
            continue: t.cart.continue,
            total: t.cart.total,
            checkout: t.cart.checkout,
            viewCart: t.cart.viewCart,
            quantity: t.cart.quantity,
            decrease: t.cart.decrease,
            increase: t.cart.increase,
            remove: t.cart.remove,
            coupon: t.cart.coupon,
          }}
        />
        {contact && <ContactWidget config={contact} />}
        <SocialProof lang={lang} labels={socialProof} />
      </body>
    </html>
  );
}
