import Link from "next/link";
import { notFound, redirect } from "next/navigation";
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

export default async function OrdersPage({ params }) {
  const { lang } = await params;
  if (!(await isLocale(lang))) notFound();

  const token = await getCustomerToken();
  if (!token) redirect(`/${lang}/login`);

  const result = await loadApi("/customer-orders", token, lang);
  if (result.error?.status === 401) redirect(`/api/auth/reset?lang=${lang}`);

  const { account } = await getAuthTexts(lang);

  const locale = lang === "bn" ? "bn-BD" : "en-US";
  const orders = result.error
    ? null
    : listItems(result.data)
        .slice()
        .sort((a, b) => new Date(pick(b, "createdAt", "created_at") ?? 0) - new Date(pick(a, "createdAt", "created_at") ?? 0));

  return (
    <>
      <h1 className="text-2xl font-bold text-heading">{account.orders}</h1>

      <section className="rounded-2xl border border-subtle bg-white p-5 shadow-sm">
        {orders === null ? (
          <p className="text-sm text-body">{account.ordersFailed}</p>
        ) : orders.length === 0 ? (
          <p className="text-sm text-body">{account.noOrders}</p>
        ) : (
          <ul className="space-y-2">
            {orders.map((order, index) => {
              const id = idOf(order);
              const created = new Date(pick(order, "createdAt", "created_at") ?? "");
              const total = pick(order, "grandTotal", "grand_total", "baseGrandTotal");
              const status = String(pick(order, "status") ?? "");

              const content = (
                <>
                  <div>
                    <p className="font-semibold text-heading">
                      {account.order} #{pick(order, "incrementId", "increment_id", "id")}
                    </p>
                    {!Number.isNaN(created.getTime()) && (
                      <p className="text-sm text-body">{created.toLocaleDateString(locale)}</p>
                    )}
                  </div>
                  <div className="text-right text-sm">
                    {total !== null && <p className="font-semibold text-heading">{formatMoney(total, lang)}</p>}
                    {status && <p className="text-body">{account.statuses[status.toLowerCase()] ?? status}</p>}
                    {id && <p className="font-semibold text-brand">{account.viewDetails}</p>}
                  </div>
                </>
              );

              const row = "flex flex-wrap items-center justify-between gap-2 rounded-lg border border-subtle p-3";

              return (
                <li key={id || index}>
                  {id ? (
                    <Link href={`/${lang}/account/orders/${id}`} className={`${row} hover:bg-secondary`}>
                      {content}
                    </Link>
                  ) : (
                    <div className={row}>{content}</div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </>
  );
}
