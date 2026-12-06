import { notFound } from "next/navigation";
import AccountNav from "@/components/AccountNav";
import { logoutAction } from "@/actions/auth";
import { getAccountMenuTexts } from "@/lib/auth-texts";
import { isLocale } from "@/lib/i18n";

// The frame of every account page: the links on one side, the page on the other.
// Each page checks the sign in itself (and sends a signed-out visitor to the sign in page).
export default async function AccountLayout({ children, params }) {
  const { lang } = await params;
  if (!(await isLocale(lang))) notFound();

  const menu = await getAccountMenuTexts(lang);

  const items = [
    { href: `/${lang}/account`, label: menu.profile, exact: true },
    { href: `/${lang}/account/addresses`, label: menu.addresses },
    { href: `/${lang}/account/orders`, label: menu.orders },
    { href: `/${lang}/wishlist`, label: menu.wishlist },
    { href: `/${lang}/track-order`, label: menu.trackOrder },
  ];

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 md:flex-row md:items-start">
      <aside className="w-full shrink-0 rounded-2xl border border-subtle bg-white p-3 shadow-sm md:w-56">
        <AccountNav items={items} />

        <form action={logoutAction.bind(null, lang)} className="mt-2 border-t border-subtle pt-2">
          <button
            type="submit"
            className="w-full rounded-lg px-3 py-2 text-left text-base text-heading hover:bg-secondary"
          >
            {menu.logout}
          </button>
        </form>
      </aside>

      <div className="min-w-0 flex-1 space-y-6">{children}</div>
    </div>
  );
}
