import { getAccountMenuTexts } from "@/lib/auth-texts";
import { getLocaleSettings } from "@/lib/i18n";
import { getSiteContent, localizeLink } from "@/lib/site-content";
import Link from "next/link";
import { Suspense } from "react";
import AccountMenu from "./AccountMenu";
import CartLink from "./CartLink";
import CategoryNav from "./CategoryNav";
import LocaleSwitcher from "./LocaleSwitcher";
import MenuButton from "./MenuButton";
import MobileMenu from "./MobileMenu";
import ScrollHeader from "./ScrollHeader";
import SearchBox from "./SearchBox";
import { TruckIcon } from "./icons";

// Wide screens: top bar (promo + language), then logo / search / cart row, then the category row.
// Scrolling down hides the top bar only; the rest stays sticky.
// Phones: logo row (hamburger, logo, language, cart, account) and the search row. Scrolling down hides the
// logo row; the hamburger and the account (user) icon then sit beside the search bar (the cart is the floating cart button). The category strip is not sticky
// on phones; the hamburger opens the full category list.
// The track order icon (truck) sits before the cart icon on wide screens and phones; its label is the
// account menu's "trackOrder" text, so it follows the language.
// The promo line (text, button text, link) is written by the shop owner in the Bagisto admin
// (Configure > General > Content > Header Offer Title); without it the top bar shows only the language switch.
export default async function Header({ lang, t }) {
  const iconButton = "rounded-full p-2 text-heading hover:bg-secondary";
  const { locales } = await getLocaleSettings();
  // Label of each language: the storefront's short label if it has one, otherwise the name from Bagisto.
  const labels = Object.fromEntries(locales.map((l) => [l.code, l.name]));
  const codes = locales.map((l) => l.code);
  const menu = await getAccountMenuTexts(lang);
  const content = await getSiteContent(lang);
  const offer = content?.offer;

  return (
    <>
      <ScrollHeader>
        <div
          data-hdr-top
          className="hidden bg-brand text-sm text-white md:block"
        >
          <div className="mx-auto grid max-w-site grid-cols-[1fr_auto_1fr] items-center gap-3 px-4 py-1.5">
            {offer?.title && (
              <p className="col-start-2 text-center">
                {offer.title}
                {offer.link_title && (
                  <>
                    {" "}
                    <Link
                      href={localizeLink(offer.link, lang, codes)}
                      className="font-semibold underline"
                    >
                      {offer.link_title}
                    </Link>
                  </>
                )}
              </p>
            )}
            <div className="col-start-3 flex justify-end">
              {codes.length > 1 && (
                <Suspense fallback={null}>
                  <LocaleSwitcher
                    lang={lang}
                    codes={codes}
                    labels={labels}
                    variant="bar"
                  />
                </Suspense>
              )}
            </div>
          </div>
        </div>

        <div className="border-b border-subtle bg-page">
          <div className="mx-auto max-w-site px-4 md:flex md:items-center md:gap-4 md:py-3">
            <div
              data-hdr-row
              className="flex items-center gap-1 py-2 md:contents"
            >
              <MenuButton
                label={t.header.menu}
                closeLabel={t.header.menuClose}
                className={`${iconButton} -ml-2 md:hidden`}
              />

              <Link
                href={`/${lang}`}
                aria-label={t.site.name}
                className="mr-auto min-w-0 md:order-1 md:mr-0 md:shrink-0"
              >
                <img
                  src="/logo.svg"
                  alt={t.site.name}
                  className="h-10 w-auto max-w-full object-contain object-left md:h-12 md:max-w-none"
                />
              </Link>

              {codes.length > 1 && (
                <div className="md:hidden">
                  <Suspense fallback={null}>
                    <LocaleSwitcher
                      lang={lang}
                      codes={codes}
                      labels={labels}
                      variant="compact"
                      shortLabel={t.header.langShort}
                      menuLabel={t.header.language}
                    />
                  </Suspense>
                </div>
              )}

              <div className="-mr-2 flex items-center md:order-3 md:mr-0 md:gap-1">
                <Link
                  href={`/${lang}/track-order`}
                  aria-label={menu.trackOrder}
                  title={menu.trackOrder}
                  className="inline-flex items-center justify-center rounded-full p-2 text-heading hover:bg-secondary"
                >
                  <TruckIcon />
                </Link>
                <CartLink lang={lang} label={t.header.cart} />
                <AccountMenu
                  lang={lang}
                  label={t.header.account}
                  className={iconButton}
                  labels={menu}
                />
              </div>
            </div>

            <div className="flex items-center pb-2 pt-2 py-8 md:contents">
              {/* Phones: these two appear only while the logo row is hidden. */}
              <div className="hdr-compact-menu md:hidden">
                <MenuButton
                  label={t.header.menu}
                  closeLabel={t.header.menuClose}
                  className={`${iconButton} -ml-2`}
                />
              </div>

              <div className="min-w-0 flex-1 md:order-2 md:ml-auto md:w-full md:max-w-lg md:flex-initial">
                <SearchBox
                  lang={lang}
                  labels={{
                    placeholder: t.header.searchPlaceholder,
                    button: t.header.searchButton,
                    viewAll: t.header.viewAll,
                    noResults: t.header.noResults,
                  }}
                />
              </div>

              <div className="hdr-compact-cart md:hidden">
                <AccountMenu
                  lang={lang}
                  label={t.header.account}
                  className={iconButton}
                  labels={menu}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="hidden md:block">
          <CategoryNav lang={lang} />
        </div>
      </ScrollHeader>

      <div className="md:hidden">
        <CategoryNav lang={lang} />
      </div>

      <Suspense fallback={null}>
        <MobileMenu
          lang={lang}
          labels={{
            cart: t.header.cart,
            trackOrder: menu.trackOrder,
            title: t.header.menu,
            close: t.header.menuClose,
            expand: t.header.submenuOpen,
            collapse: t.header.submenuClose,
          }}
        />
      </Suspense>
    </>
  );
}
