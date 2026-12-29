import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import AccountFrame from "@/components/AccountFrame";
import AccountPageHeader from "@/components/AccountPageHeader";
import ProductCard from "@/components/ProductCard";
import { BigHeartIcon } from "@/components/account-icons";
import { bagistoFetch } from "@/lib/bagisto";
import { getAccountMenuTexts, getAuthTexts } from "@/lib/auth-texts";
import { getCustomerToken } from "@/lib/customer";
import { getDictionary, isLocale } from "@/lib/i18n";
import { fetchWishlist, wishlistProductId } from "@/lib/wishlist";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }) {
  const { lang } = await params;
  if (!(await isLocale(lang))) return {};

  return { title: (await getAccountMenuTexts(lang)).wishlist };
}

// The product behind one wishlist line: the one the API sent along, or else fetched by id.
async function loadProduct(item, lang) {
  // The product that came along with the line is used only when it has everything a card shows.
  const embedded = item?.product;
  if (
    embedded &&
    typeof embedded === "object" &&
    embedded.id &&
    embedded.name &&
    embedded.urlKey &&
    embedded.baseImageUrl &&
    embedded.price !== undefined &&
    embedded.isSaleable !== undefined
  ) {
    return embedded;
  }

  const id = wishlistProductId(item);
  if (!id) return null;

  try {
    return await bagistoFetch(`/products/${id}`, { locale: lang });
  } catch (error) {
    console.error("wishlist: product", id, "not available", error.status ?? "", error.message);
    return null;
  }
}

export default async function WishlistPage({ params }) {
  const { lang } = await params;
  if (!(await isLocale(lang))) notFound();

  const token = await getCustomerToken();
  if (!token) redirect(`/${lang}/login`);

  let items = null;
  let failure = null;
  try {
    items = await fetchWishlist(token, lang);
  } catch (error) {
    failure = error;
  }

  // Bagisto no longer accepts this token: clear the cookies and sign in again.
  if (failure?.status === 401) redirect(`/api/auth/reset?lang=${lang}`);
  if (failure) console.error("wishlist page failed", failure.status ?? "", failure.message, failure.detail ?? "");

  const [t, menu, auth] = await Promise.all([getDictionary(lang), getAccountMenuTexts(lang), getAuthTexts(lang)]);

  const products = (await Promise.all((items ?? []).slice(0, 48).map((item) => loadProduct(item, lang)))).filter(
    (product) => product && product.status !== false
  );

  // The wishlist sits in the same frame as the other account pages.
  return (
    <AccountFrame lang={lang}>
      <AccountPageHeader title={menu.wishlist} />

      {failure ? (
        <p className="text-body">{auth.wishlist.failed}</p>
      ) : products.length === 0 ? (
        <div className="flex flex-col items-center gap-4 py-16 text-center">
          <BigHeartIcon className="text-slate-300" />
          <p className="text-lg text-heading">{auth.wishlist.empty}</p>
          <Link
            href={`/${lang}`}
            className="mt-2 inline-block rounded-lg bg-brand px-6 py-3 font-semibold text-white hover:bg-brand-alt"
          >
            {t.cart.continue}
          </Link>
        </div>
      ) : (
        <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} lang={lang} t={t} />
          ))}
        </ul>
      )}
    </AccountFrame>
  );
}
