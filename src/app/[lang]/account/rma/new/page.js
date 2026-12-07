import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import AccountPageHeader from "@/components/AccountPageHeader";
import RmaForm from "@/components/RmaForm";
import { loadApi, pick } from "@/lib/account";
import { getAuthTexts } from "@/lib/auth-texts";
import { getCustomerToken, listItems } from "@/lib/customer";
import { formatMoney } from "@/lib/format";
import { isLocale } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }) {
  const { lang } = await params;
  if (!(await isLocale(lang))) return {};

  return { title: (await getAuthTexts(lang)).rma.newRequest };
}

const control = "rounded-lg border border-subtle bg-white px-3 py-2.5 text-sm text-heading outline-none focus:border-brand";

// A new request in two steps: first the order, then (with ?order=<id>) the item and the details.
export default async function NewRmaPage({ params, searchParams }) {
  const { lang } = await params;
  const { order: orderParam } = await searchParams;
  if (!(await isLocale(lang))) notFound();

  const token = await getCustomerToken();
  if (!token) redirect(`/${lang}/login`);

  const { rma } = await getAuthTexts(lang);
  const locale = lang === "bn" ? "bn-BD" : "en-US";
  const orderId = /^\d+$/.test(String(orderParam ?? "")) ? String(orderParam) : "";

  const back = (
    <Link href={`/${lang}/account/rma`} className="text-sm font-semibold text-brand underline">
      {rma.backToList}
    </Link>
  );

  // The orders a request can still be raised for.
  const ordersResult = await loadApi("/returnable-orders", token, lang);
  if (ordersResult.error?.status === 401) redirect(`/api/auth/reset?lang=${lang}`);

  if (ordersResult.error) {
    return (
      <>
        <AccountPageHeader title={rma.newRequest}>{back}</AccountPageHeader>
        <p className="text-sm text-body">{rma.loadFailed}</p>
      </>
    );
  }

  const orders = listItems(ordersResult.data).map((entry) => ({
    id: String(pick(entry, "id") ?? "").split("/").pop(),
    number: String(pick(entry, "incrementId", "increment_id") ?? ""),
    total: pick(entry, "grandTotal", "grand_total"),
    date: new Date(String(pick(entry, "createdAt", "created_at") ?? "")),
  }));

  // Step 1: choose the order.
  if (!orderId || !orders.some((entry) => entry.id === orderId)) {
    return (
      <>
        <AccountPageHeader title={rma.newRequest}>{back}</AccountPageHeader>

        {orders.length === 0 ? (
          <p className="text-sm text-body">{rma.noReturnableOrders}</p>
        ) : (
          <form method="get" action={`/${lang}/account/rma/new`} className="space-y-4 rounded-xl border border-subtle bg-white p-5">
            <label className="block text-sm font-medium text-heading">
              {rma.chooseOrder}
              <select name="order" required defaultValue="" className={`${control} mt-1 block w-full`}>
                <option value="" disabled>
                  {rma.chooseOrder}
                </option>
                {orders.map((entry) => (
                  <option key={entry.id} value={entry.id}>
                    {[
                      `#${entry.number || entry.id}`,
                      Number.isNaN(entry.date.getTime()) ? "" : entry.date.toLocaleDateString(locale),
                      entry.total === null ? "" : formatMoney(entry.total, lang),
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </option>
                ))}
              </select>
            </label>
            <p className="text-sm text-body">{rma.chooseOrderHelp}</p>
            <button type="submit" className="rounded-lg bg-brand px-5 py-2.5 font-semibold text-white">
              {rma.continue}
            </button>
          </form>
        )}
      </>
    );
  }

  // Step 2: the item and the details of the chosen order.
  const [itemsResult, returnReasons, cancelReasons, fieldsResult] = await Promise.all([
    loadApi(`/returnable-items?order_id=${orderId}`, token, lang),
    loadApi("/return-reasons?resolution_type=return", token, lang),
    loadApi("/return-reasons?resolution_type=cancel_items", token, lang),
    loadApi("/return-custom-fields", token, lang),
  ]);

  const number = orders.find((entry) => entry.id === orderId)?.number ?? "";

  const items = itemsResult.error
    ? null
    : listItems(itemsResult.data)
        .map((entry) => ({
          orderItemId: String(pick(entry, "orderItemId", "order_item_id") ?? ""),
          name: String(pick(entry, "name") ?? ""),
          sku: String(pick(entry, "sku") ?? ""),
          forReturnQuantity: Number(pick(entry, "forReturnQuantity", "for_return_quantity") ?? 0),
          forCancelQuantity: Number(pick(entry, "forCancelQuantity", "for_cancel_quantity") ?? 0),
          currentQuantity: Number(pick(entry, "currentQuantity", "current_quantity") ?? 0),
        }))
        .filter((entry) => entry.orderItemId && entry.currentQuantity > 0 && (entry.forReturnQuantity > 0 || entry.forCancelQuantity > 0));

  const reasonList = (result) =>
    result.error ? [] : listItems(result.data).map((entry) => ({ id: String(entry.id), title: String(entry.title ?? "") }));

  const fields = fieldsResult.error
    ? []
    : listItems(fieldsResult.data).map((entry) => ({
        id: String(entry.id),
        label: String(pick(entry, "label", "code") ?? ""),
        type: String(entry.type ?? "text"),
        required: pick(entry, "isRequired", "is_required") === true,
        validation: pick(entry, "inputValidation", "input_validation"),
        options: (Array.isArray(entry.options) ? entry.options : []).map((option) => ({
          value: String(option.value ?? ""),
          name: String(option.name ?? option.value ?? ""),
        })),
      }));

  const head = (
    <AccountPageHeader title={rma.newRequest}>
      <Link href={`/${lang}/account/rma/new`} className="text-sm font-semibold text-brand underline">
        {rma.chooseAnotherOrder}
      </Link>
    </AccountPageHeader>
  );

  if (items === null) {
    return (
      <>
        {head}
        <p className="text-sm text-body">{rma.loadFailed}</p>
      </>
    );
  }

  if (items.length === 0) {
    return (
      <>
        {head}
        <p className="text-sm text-body">{rma.noReturnableItems}</p>
      </>
    );
  }

  return (
    <>
      {head}
      <RmaForm
        lang={lang}
        labels={rma}
        orderId={orderId}
        orderNumber={number}
        items={items}
        reasons={{ return: reasonList(returnReasons), cancel_items: reasonList(cancelReasons) }}
        fields={fields}
      />
    </>
  );
}
