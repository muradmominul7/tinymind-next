import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { addressLine, districtName, loadApi, orderPersonName, pick } from "@/lib/account";
import { getAuthTexts } from "@/lib/auth-texts";
import { firstItem, getCustomerToken } from "@/lib/customer";
import { formatMoney, formatNumber } from "@/lib/format";
import { isLocale } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }) {
  const { lang } = await params;
  if (!(await isLocale(lang))) return {};

  return { title: (await getAuthTexts(lang)).account.orderDetails };
}

const card = "rounded-2xl border border-subtle bg-white p-5 shadow-sm";
const row = "flex justify-between gap-4 border-b border-subtle py-2 last:border-0";

// The address the order is delivered to: the shipping address, or else the billing one.
function deliveryAddress(addresses) {
  const list = Array.isArray(addresses) ? addresses : [];
  const type = (item) => String(pick(item, "addressType", "address_type") ?? "");

  return list.find((item) => type(item) === "order_shipping") ?? list.find((item) => type(item) === "order_billing") ?? list[0] ?? null;
}

export default async function OrderDetailPage({ params }) {
  const { lang, id } = await params;
  if (!(await isLocale(lang))) notFound();
  if (!/^\d+$/.test(id)) notFound();

  const token = await getCustomerToken();
  if (!token) redirect(`/${lang}/login`);

  const result = await loadApi(`/customer-orders/${id}`, token, lang);

  if (result.error?.status === 401) redirect(`/api/auth/reset?lang=${lang}`);
  // Not found, or an order of somebody else: Bagisto only gives a customer their own orders.
  if ([403, 404].includes(result.error?.status)) notFound();

  const { account } = await getAuthTexts(lang);
  const back = (
    <Link href={`/${lang}/account/orders`} className="text-sm font-semibold text-brand underline">
      {account.backToOrders}
    </Link>
  );

  if (result.error) {
    return (
      <>
        {back}
        <section className={card}>
          <p className="text-sm text-body">{account.orderFailed}</p>
        </section>
      </>
    );
  }

  const order = firstItem(result.data);
  const number = pick(order, "incrementId", "increment_id", "id");
  const created = new Date(pick(order, "createdAt", "created_at") ?? "");
  const status = String(pick(order, "status") ?? "");
  const locale = lang === "bn" ? "bn-BD" : "en-US";

  const items = Array.isArray(order?.items) ? order.items : [];
  const money = (...keys) => {
    const value = pick(order, ...keys);
    return value === null ? null : Number(value);
  };

  const subTotal = money("subTotal", "sub_total");
  const discount = money("discountAmount", "discount_amount");
  const shipping = money("shippingAmount", "shipping_amount");
  const tax = money("taxAmount", "tax_amount");
  const grandTotal = money("grandTotal", "grand_total");
  const coupon = pick(order, "couponCode", "coupon_code");
  const shippingTitle = pick(order, "shippingTitle", "shipping_title");
  const paymentTitle = pick(order?.payment, "methodTitle", "method_title");

  const place = deliveryAddress(order?.addresses);
  const placeName = place ? orderPersonName(pick(place, "firstName", "first_name"), pick(place, "lastName", "last_name")) : "";
  const placePhone = place ? String(pick(place, "phone") ?? "") : "";
  const placeLine = place ? addressLine(pick(place, "address1"), pick(place, "address")) : "";
  const placeDistrict = place ? districtName(pick(place, "state"), pick(place, "city")) : "";

  return (
    <>
      {back}

      <section className={card}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-heading">
              {account.order} #{number}
            </h1>
            {!Number.isNaN(created.getTime()) && (
              <p className="mt-1 text-sm text-body">
                {account.placedOn}: {created.toLocaleDateString(locale)}
              </p>
            )}
          </div>

          {status && (
            <p className="rounded-full bg-brand/10 px-3 py-1 text-sm font-semibold text-brand">
              {account.statuses[status.toLowerCase()] ?? status}
            </p>
          )}
        </div>

        <Link
          href={`/${lang}/track-order?order=${encodeURIComponent(String(number ?? ""))}`}
          className="mt-4 inline-block rounded-lg border-2 border-brand px-4 py-2 text-sm font-semibold text-brand hover:bg-brand hover:text-white"
        >
          {account.trackOrder}
        </Link>
      </section>

      <section className={card}>
        <h2 className="mb-3 text-lg font-semibold text-heading">{account.itemsTitle}</h2>

        {items.length === 0 ? (
          <p className="text-sm text-body">{account.noItems}</p>
        ) : (
          <ul>
            {items.map((item, index) => {
              const qty = pick(item, "qtyOrdered", "qty_ordered");
              const price = pick(item, "price");
              const total = pick(item, "total");

              return (
                <li key={pick(item, "id") ?? index} className={row}>
                  <div className="min-w-0">
                    <p className="font-medium text-heading">{pick(item, "name") ?? pick(item, "sku")}</p>
                    <p className="text-sm text-body">
                      {qty !== null && `${account.quantity}: ${formatNumber(qty, lang)}`}
                      {qty !== null && price !== null && " × "}
                      {price !== null && formatMoney(price, lang)}
                    </p>
                  </div>
                  {total !== null && <p className="shrink-0 font-semibold text-heading">{formatMoney(total, lang)}</p>}
                </li>
              );
            })}
          </ul>
        )}

        <dl className="mt-4 text-sm">
          {subTotal !== null && (
            <div className={row}>
              <dt className="text-body">{account.subtotal}</dt>
              <dd className="font-medium text-heading">{formatMoney(subTotal, lang)}</dd>
            </div>
          )}
          {discount ? (
            <div className={row}>
              <dt className="text-body">
                {account.discount}
                {coupon ? ` (${coupon})` : ""}
              </dt>
              <dd className="font-medium text-heading">- {formatMoney(Math.abs(discount), lang)}</dd>
            </div>
          ) : null}
          {shipping !== null && (
            <div className={row}>
              <dt className="text-body">
                {account.shipping}
                {shippingTitle ? ` (${shippingTitle})` : ""}
              </dt>
              <dd className="font-medium text-heading">{formatMoney(shipping, lang)}</dd>
            </div>
          )}
          {tax ? (
            <div className={row}>
              <dt className="text-body">{account.tax}</dt>
              <dd className="font-medium text-heading">{formatMoney(tax, lang)}</dd>
            </div>
          ) : null}
          {grandTotal !== null && (
            <div className={row}>
              <dt className="font-semibold text-heading">{account.grandTotal}</dt>
              <dd className="font-bold text-heading">{formatMoney(grandTotal, lang)}</dd>
            </div>
          )}
        </dl>
      </section>

      <section className={card}>
        <h2 className="mb-3 text-lg font-semibold text-heading">{account.deliveryAddress}</h2>

        {place ? (
          <div className="space-y-1 text-sm">
            {placeName && <p className="font-medium text-heading">{placeName}</p>}
            {placePhone && <p className="text-body">{placePhone}</p>}
            {(placeLine || placeDistrict) && (
              <p className="text-body">{[placeLine, placeDistrict].filter(Boolean).join(", ")}</p>
            )}
          </div>
        ) : (
          <p className="text-sm text-body">{account.noAddress}</p>
        )}

        {paymentTitle && (
          <p className="mt-4 border-t border-subtle pt-3 text-sm">
            <span className="text-body">{account.payment}: </span>
            <span className="font-medium text-heading">{paymentTitle}</span>
          </p>
        )}
      </section>
    </>
  );
}
