import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import AccountPageHeader from "@/components/AccountPageHeader";
import ListFilters from "@/components/ListFilters";
import ListPagination from "@/components/ListPagination";
import { fetchMyOrders, readListParams } from "@/lib/account-lists";
import { getAuthTexts } from "@/lib/auth-texts";
import { getCustomerToken } from "@/lib/customer";
import { formatMoney } from "@/lib/format";
import { isLocale } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }) {
  const { lang } = await params;
  if (!(await isLocale(lang))) return {};

  return { title: (await getAuthTexts(lang)).account.orders };
}

const cell = "px-4 py-4 sm:px-6";

// The customer's orders as a table: search by order number, a status filter, 10, 20 or 50 to a page, and pages.
// The list comes from tinymind-headless (see lib/account-lists.js).
export default async function OrdersPage({ params, searchParams }) {
  const { lang } = await params;
  const query = readListParams(await searchParams);
  if (!(await isLocale(lang))) notFound();

  const token = await getCustomerToken();
  if (!token) redirect(`/${lang}/login`);

  const { account } = await getAuthTexts(lang);

  // Only the statuses the storefront knows can be chosen ("fraud" reads the same as "canceled").
  const statuses = Object.keys(account.statuses).filter((code) => code !== "fraud");
  const status = statuses.includes(query.status) ? query.status : "";

  const result = await fetchMyOrders(token, { ...query, status });
  if (result.expired) redirect(`/api/auth/reset?lang=${lang}`);

  const base = `/${lang}/account/orders`;
  const locale = lang === "bn" ? "bn-BD" : "en-US";
  const list = result.data;

  return (
    <>
      <AccountPageHeader title={account.orders} />

      {result.error ? (
        <p className="text-sm text-body">{account.ordersFailed}</p>
      ) : (
        <>
          <ListFilters
            action={base}
            labels={{ ...account, resultsCount: account.resultsCount }}
            q={query.q}
            status={status}
            perPage={list.perPage}
            statusOptions={statuses.map((code) => ({ value: code, label: account.statuses[code] }))}
            total={list.total}
          />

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
                {list.items.length === 0 ? (
                  <tr className="border-t border-subtle">
                    <td colSpan={5} className="px-4 py-6 text-center text-body">
                      {account.noOrders}
                    </td>
                  </tr>
                ) : (
                  list.items.map((order) => {
                    const created = new Date(order.createdAt);
                    const code = String(order.status ?? "").toLowerCase();

                    return (
                      <tr key={order.id} className="border-t border-subtle text-body">
                        <td className={`${cell} font-medium text-heading`}>#{order.incrementId}</td>
                        <td className={cell}>{Number.isNaN(created.getTime()) ? "" : created.toLocaleDateString(locale)}</td>
                        <td className={cell}>{formatMoney(order.grandTotal, lang)}</td>
                        <td className={cell}>{account.statuses[code] ?? code}</td>
                        <td className={`${cell} text-right`}>
                          <Link href={`/${lang}/account/orders/${order.id}`} className="font-semibold text-brand underline">
                            {account.viewDetails}
                          </Link>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <ListPagination
            base={base}
            params={{ q: query.q, status, perPage: list.perPage }}
            page={list.page}
            lastPage={list.lastPage}
            labels={account}
          />
        </>
      )}
    </>
  );
}
