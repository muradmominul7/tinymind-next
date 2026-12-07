import { logoutAction } from "@/actions/auth";
import { loadApi, pick, profileName } from "@/lib/account";
import { getAccountMenuTexts, getAuthTexts } from "@/lib/auth-texts";
import { isPlaceholderEmail } from "@/lib/checkout";
import { firstItem, getCustomerToken } from "@/lib/customer";
import AccountBreadcrumb from "./AccountBreadcrumb";
import AccountNav from "./AccountNav";
import { ProfileIcon } from "./account-icons";

// The frame of the account area (profile, addresses, orders, wishlist): the way back on top, on the left the
// "Hello" card and the menu, on the right the page. Each page checks the sign in itself.
export default async function AccountFrame({ lang, children }) {
  const [menu, { account }, token] = await Promise.all([
    getAccountMenuTexts(lang),
    getAuthTexts(lang),
    getCustomerToken(),
  ]);

  // The card shows the name and the real e-mail; without a real e-mail (made-up ones are never shown) the mobile number.
  let name = "";
  let line = "";
  if (token) {
    const result = await loadApi("/customer-profile", token, lang);
    const profile = result.error ? null : firstItem(result.data);

    if (profile) {
      const email = String(pick(profile, "email") ?? "").trim();
      name = profileName(profile);
      line = email && !isPlaceholderEmail(email) ? email : String(pick(profile, "phone") ?? "");
    }
  }

  const items = [
    { href: `/${lang}/account`, label: menu.profile, icon: "profile", exact: true },
    { href: `/${lang}/account/addresses`, label: menu.addresses, icon: "address" },
    { href: `/${lang}/account/orders`, label: menu.orders, icon: "orders" },
    { href: `/${lang}/wishlist`, label: menu.wishlist, icon: "wishlist" },
    { href: `/${lang}/account/rma`, label: menu.rma, icon: "rma" },
    { href: `/${lang}/track-order`, label: menu.trackOrder, icon: "track" },
  ];

  return (
    <div>
      <AccountBreadcrumb lang={lang} items={items} labels={{ home: account.home, account: account.title }} />

      <div className="flex flex-col gap-10 lg:flex-row lg:items-start">
        <aside className="w-full shrink-0 lg:w-80">
          <div className="flex items-center gap-4 rounded-xl border border-subtle bg-white p-5">
            <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-secondary text-body">
              <ProfileIcon width={30} height={30} />
            </span>
            <div className="min-w-0">
              <p className="truncate text-xl font-medium text-heading">
                {account.hello} {name}
              </p>
              {line && <p className="truncate text-sm text-body">{line}</p>}
            </div>
          </div>

          <h2 className="mb-4 mt-8 text-xl font-medium text-heading">{account.title}</h2>

          <AccountNav items={items}>
            <form action={logoutAction.bind(null, lang)}>
              <button
                type="submit"
                className="flex w-full items-center px-5 py-4 text-left text-lg text-heading hover:bg-secondary"
              >
                {menu.logout}
              </button>
            </form>
          </AccountNav>
        </aside>

        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </div>
  );
}
