import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import AccountPageHeader from "@/components/AccountPageHeader";
import ListFilters from "@/components/ListFilters";
import ListPagination from "@/components/ListPagination";
import { fetchMyReturns, readListParams } from "@/lib/account-lists";
import { getAuthTexts } from "@/lib/auth-texts";
import { getCustomerToken } from "@/lib/customer";
import { isLocale } from "@/lib/i18n";
import { safeColor, statusName } from "@/lib/rma";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }) {
  const { lang } = await params;
  if (!(await isLocale(lang))) return {};

  return { title: (await getAuthTexts(lang)).menu.rma };
}

const cell = "px-4 py-4 sm:px-6";

// The customer's return and cancel requests as a table: search by RMA number, order number or product name,
// a status filter, 10, 20 or 50 to a page, and pages. The list comes from tinymind-headless.
export default async function RmaListPage({ params, searchParams }) {
  const { lang } = await params;
  const query = readListParams(await searchParams);
  if (!(await isLocale(lang))) notFound();

  const token = await getCustomerToken();
  if (!token) redirect(`/${lang}/login`);

  const { rma } = await getAuthTexts(lang);
  const result = await fetchMyReturns(token, query);
  if (result.expired) redirect(`/api/auth/reset?lang=${lang}`);

  const base = `/${lang}/account/rma`;
  const locale = lang === "bn" ? "bn-BD" : "en-US";
  const list = result.data;

  // The filter offers the active statuses of the shop, so a status the owner added is there too.
  const statuses = list?.statuses ?? [];
  const status = statuses.some((entry) => String(entry.id) === query.status) ? query.status : "";

  const button = "rounded-lg border border-subtle bg-white px-6 py-3 text-base font-medium text-brand hover:bg-secondary";

  return (
    <>
      <AccountPageHeader title={rma.title}>
        <Link href={`${base}/new`} className={button}>
          {rma.newRequest}
        </Link>
      </AccountPageHeader>

      {result.error ? (
        <p className="text-sm text-body">{rma.loadFailed}</p>
      ) : (
        <>
          <ListFilters
            action={base}
            labels={rma}
            q={query.q}
            status={status}
            perPage={list.perPage}
            statusOptions={statuses.map((entry) => ({
              value: String(entry.id),
              label: statusName(entry.id, entry.title, rma.statusNames),
            }))}
            total={list.total}
          />

          <div className="overflow-x-auto rounded-xl border border-subtle bg-white">
            <table className="w-full min-w-[44rem] text-left text-sm">
              <thead className="bg-secondary text-heading">
                <tr>
                  <th className={`${cell} font-medium`}>{rma.id}</th>
                  <th className={`${cell} font-medium`}>{rma.orderRef}</th>
                  <th className={`${cell} font-medium`}>{rma.product}</th>
                  <th className={`${cell} font-medium`}>{rma.status}</th>
                  <th className={`${cell} font-medium`}>{rma.quantity}</th>
                  <th className={`${cell} font-medium`}>{rma.createdAt}</th>
                  <th className={`${cell} text-right font-medium`}>{rma.actions}</th>
                </tr>
              </thead>
              <tbody>
                {list.items.length === 0 ? (
                  <tr className="border-t border-subtle">
                    <td colSpan={7} className="px-4 py-6 text-center text-body">
                      {rma.noRequests}
                    </td>
                  </tr>
                ) : (
                  list.items.map((request) => {
                    const created = new Date(request.createdAt);

                    return (
                      <tr key={request.id} className="border-t border-subtle text-body">
                        <td className={`${cell} font-medium text-heading`}>#{request.id}</td>
                        <td className={cell}>{request.orderIncrementId && `#${request.orderIncrementId}`}</td>
                        <td className={cell}>{request.productName}</td>
                        <td className={cell}>
                          <span className="inline-flex items-center gap-2">
                            <span
                              className="h-2.5 w-2.5 shrink-0 rounded-full"
                              style={{ backgroundColor: safeColor(request.statusColor) }}
                              aria-hidden="true"
                            />
                            {statusName(request.statusId, request.statusTitle, rma.statusNames)}
                          </span>
                        </td>
                        <td className={cell}>{request.quantity ?? ""}</td>
                        <td className={cell}>{Number.isNaN(created.getTime()) ? "" : created.toLocaleDateString(locale)}</td>
                        <td className={`${cell} text-right`}>
                          <Link href={`${base}/${request.id}`} className="font-semibold text-brand underline">
                            {rma.view}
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
            labels={rma}
          />
        </>
      )}
    </>
  );
}
