import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import AccountPageHeader from "@/components/AccountPageHeader";
import { idOf, loadApi, pick } from "@/lib/account";
import { getAuthTexts } from "@/lib/auth-texts";
import { getCustomerToken, listItems } from "@/lib/customer";
import { formatMoney } from "@/lib/format";
import { isLocale } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }) {
  const { lang } = await params;
  if (!(await isLocale(lang))) return {};

  return { title: (await getAuthTexts(lang)).account.orders };
}

const cell = "px-4 py-4 sm:px-6";
const control = "rounded-lg border border-subtle bg-white px-3 py-2.5 text-sm text-heading outline-none focus:border-brand";

// The orders of the customer as a table, with a filter on the status. Bagisto gives the latest 10 orders of the
// chosen status (its order list has no search and no pages), so the page says so when there are more.
export default async function OrdersPage({ params, searchParams }) {
  const { lang } = await params;
  const { status: statusParam } = await searchParams;
  if (!(await isLocale(lang))) notFound();

  const token = await getCustomerToken();
  if (!token) redirect(`/${lang}/login`);

  const { account } = await getAuthTexts(lang);

  // Only the statuses the storefront knows can be chosen ("fraud" reads the same as "canceled").
  const statuses = Object.keys(account.statuses).filter((code) => code !== "fraud");
  const status = statuses.includes(String(statusParam)) ? String(statusParam) : "";

  const result = await loadApi(
    status ? `/customer-orders?status=${encodeURIComponent(status)}` : "/customer-orders",
    token,
    lang
  );
  if (result.error?.status === 401) redirect(`/api/auth/reset?lang=${lang}`);

  const locale = lang === "bn" ? "bn-BD" : "en-US";
  const time = (order) => new Date(pick(order, "createdAt", "created_at") ?? 0).getTime() || 0;
  const orders = result.error ? null : listItems(result.data).slice().sort((a, b) => time(b) - time(a));
  const total = orders ? Number(result.data?.totalItems ?? result.data?.["hydra:totalItems"] ?? orders.length) : 0;

  return (
    <>
      <AccountPageHeader title={account.orders} />

      {orders === null ? (
        <p className="text-sm text-body">{account.ordersFailed}</p>
      ) : (
        <>
          <form method="get" action={`/${lang}/account/orders`} className="mb-4 flex flex-wrap items-center gap-3">
            <p className="mr-auto text-sm text-body">
              {account.resultsCount.replace("{count}", String(total))}
              {total > orders.length && ` ${account.latestOnly.replace("{shown}", String(orders.length))}`}
            </p>

            <select name="status" defaultValue={status} aria-label={account.statusLabel} className={control}>
              <option value="">{account.allStatuses}</option>
              {statuses.map((code) => (
                <option key={code} value={code}>
                  {account.statuses[code]}
                </option>
              ))}
            </select>

            <button type="submit" className={`${control} font-medium hover:bg-secondary`}>
              {account.filter}
            </button>
          </form>

          <div className="overflow-x-auto rounded-xl border border-subtle bg-white">
            <table className="w-full min-w-[34rem] text-left text-sm">
              <thead className="bg-secondary text-heading">
                <tr>
                  <th className={`${cell} font-medium`}>{account.orderId}</th>
                  <th className={`${cell} font-medium`}>{account.placedOn}</th>
                  <th className={`${cell} font-medium`}>{account.total}</th>
                  <th className={`${cell} font-medium`}>{account.statusLabel}</th>
                  <th className={`${cell} text-right font-medium`}>{account.actions}</th>
                </tr>
              </thead>
              <tbody>
                {orders.length === 0 ? (
                  <tr className="border-t border-subtle">
                    <td colSpan={5} className="px-4 py-6 text-center text-body">
                      {account.noOrders}
                    </td>
                  </tr>
                ) : (
                  orders.map((order, index) => {
                    const id = idOf(order);
                    const created = new Date(pick(order, "createdAt", "created_at") ?? "");
                    const amount = pick(order, "grandTotal", "grand_total", "baseGrandTotal");
                    const code = String(pick(order, "status") ?? "").toLowerCase();

                    return (
                      <tr key={id || index} className="border-t border-subtle text-body">
                        <td className={`${cell} font-medium text-heading`}>#{pick(order, "incrementId", "increment_id", "id")}</td>
                        <td className={cell}>{Number.isNaN(created.getTime()) ? "" : created.toLocaleDateString(locale)}</td>
                        <td className={cell}>{amount === null ? "" : formatMoney(amount, lang)}</td>
                        <td className={cell}>{account.statuses[code] ?? code}</td>
                        <td className={`${cell} text-right`}>
                          {id && (
                            <Link href={`/${lang}/account/orders/${id}`} className="font-semibold text-brand underline">
                              {account.viewDetails}
                            </Link>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
    </>
  );
}
