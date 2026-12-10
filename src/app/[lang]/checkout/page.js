import CheckoutForm from "@/components/CheckoutForm";
import { BUYNOW_MODE, cartImage, readCart } from "@/lib/cart";
import { hasActiveCoupons } from "@/lib/coupons";
import { getCheckoutDefaults } from "@/lib/customer";
import { districtByCode, districtOptions } from "@/lib/districts";
import { getDictionary, isLocale } from "@/lib/i18n";
import { formatPrice } from "@/lib/product";
import { notFound, redirect } from "next/navigation";

export async function generateMetadata({ params }) {
  const { lang } = await params;
  if (!(await isLocale(lang))) return {};
  const t = await getDictionary(lang);

  return {
    title: `${t.checkout.title} | ${t.site.name}`,
    robots: { index: false },
  };
}

export default async function CheckoutPage({ params, searchParams }) {
  const { lang } = await params;
  if (!(await isLocale(lang))) notFound();

  // ?mode=buy-now = the separate cart made by the "buy now" button; otherwise the normal cart.
  const { mode } = await searchParams;
  const buyNow = mode === BUYNOW_MODE;

  const cart = await readCart(lang, { buyNow });
  const lines = cart?.items ?? [];
  if (!lines.length) redirect(`/${lang}/cart`);

  // A signed-in customer gets the form filled in; a guest gets an empty form.
  const initial = await getCheckoutDefaults(lang);
  if (initial && !districtByCode(initial.district)) initial.district = "";

  const t = await getDictionary(lang);
  const number = new Intl.NumberFormat(lang === "bn" ? "bn-BD" : "en-US");

  // The coupon box shows only when the shop has a coupon, or the cart already holds one (so it can be removed).
  const coupon = {
    show: (await hasActiveCoupons()) || Boolean(cart.couponCode),
    applied: cart.couponCode || null,
  };

  const summary = {
    subtotal: Number(cart.subtotal) || 0,
    discount: Number(cart.discountAmount) || 0,
    // For the Meta Pixel / GA4 InitiateCheckout event.
    trackItems: lines.map((line) => {
      const quantity = Number(line.quantity) || 1;
      return {
        sku: String(line.sku ?? line.productId ?? line.id),
        name: line.name,
        price: Number(line.price) || (Number(line.total) || 0) / quantity,
        quantity,
      };
    }),
    items: lines.map((line) => ({
      id: line.id,
      name: line.name,
      quantity: Number(line.quantity) || 1,
      quantityText: number.format(line.quantity),
      image: cartImage(line),
      totalText: formatPrice(line.total, lang),
    })),
  };

  return (
    <section>
      <h1 className="mb-6 text-2xl font-bold text-heading md:text-3xl">
        {t.checkout.title}
      </h1>
      <CheckoutForm
        lang={lang}
        labels={t.checkout}
        districts={districtOptions()}
        summary={summary}
        initial={initial}
        coupon={coupon}
        couponLabels={t.cart.coupon}
        qtyLabels={{
          quantity: t.cart.quantity,
          decrease: t.cart.decrease,
          increase: t.cart.increase,
        }}
        buyNow={buyNow}
      />
    </section>
  );
}
