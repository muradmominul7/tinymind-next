import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import AccountPageHeader from "@/components/AccountPageHeader";
import { loadApi } from "@/lib/account";
import { getAuthTexts } from "@/lib/auth-texts";
import { getCustomerToken, listItems } from "@/lib/customer";
import { isLocale } from "@/lib/i18n";
import { readReturn } from "@/lib/rma";

export const dynamic = "force-dynamic";

const PER_PAGE = 10;

export async function generateMetadata({ params }) {
  const { lang } = await params;
  if (!(await isLocale(lang))) return {};

  return { title: (await getAuthTexts(lang)).menu.rma };
}

const cell = "px-4 py-4 sm:px-6";

// The customer's return and cancel requests, newest first, ten to a page.
export default async function RmaListPage({ params, searchParams }) {
  const { lang } = await params;
  const { page: pageParam } = await searchParams;
  if (!(await isLocale(lang))) notFound();

  const token = await getCustomerToken();
  if (!token) redirect(`/${lang}/login`);

  const page = Math.max(1, Math.min(1000, parseInt(String(pageParam ?? "1"), 10) || 1));
  const result = await loadApi(`/returns?page=${page}&per_page=${PER_PAGE}`, token, lang);
  if (result.error?.status === 401) redirect(`/api/auth/reset?lang=${lang}`);

  const { rma } = await getAuthTexts(lang);
  const locale = lang === "bn" ? "bn-BD" : "en-US";

  const requests = result.error ? null : listItems(result.data).map(readReturn);
  const total = requests ? Number(result.data?.totalItems ?? result.data?.["hydra:totalItems"] ?? requests.length) : 0;
  const hasNext = requests ? (total > page * PER_PAGE || (total === requests.length && requests.length === PER_PAGE)) : false;

  const button = "rounded-lg border border-subtle bg-white px-6 py-3 text-base font-medium text-brand hover:bg-secondary";

  return (
    <>
      <AccountPageHeader title={rma.title}>
        <Link href={`/${lang}/account/rma/new`} className={button}>
          {rma.newRequest}
        </Link>
      </AccountPageHeader>

      {requests === null ? (
        <p className="text-sm text-body">{rma.loadFailed}</p>
      ) : (
        <>
          <div className="overflow-x-auto rounded-xl border border-subtle bg-white">
            <table className="w-full min-w-[40rem] text-left text-sm">
              <thead className="bg-secondary text-heading">
                <tr>
                  <th className={`${cell} font-medium`}>{rma.id}</th>
                  <th className={`${cell} font-medium`}>{rma.orderRef}</th>
                  <th className={`${cell} font-medium`}>{rma.status}</th>
                  <th className={`${cell} font-medium`}>{rma.quantity}</th>
                  <th className={`${cell} font-medium`}>{rma.createdAt}</th>
                  <th className={`${cell} text-right font-medium`}>{rma.actions}</th>
                </tr>
              </thead>
              <tbody>
                {requests.length === 0 ? (
                  <tr className="border-t border-subtle">
                    <td colSpan={6} className="px-4 py-6 text-center text-body">
                      {rma.noRequests}
                    </td>
                  </tr>
                ) : (
                  requests.map((request) => {
                    const created = new Date(request.createdAt);

                    return (
                      <tr key={request.id} className="border-t border-subtle text-body">
                        <td className={`${cell} font-medium text-heading`}>#{request.id}</td>
                        <td className={cell}>{request.orderNumber && `#${request.orderNumber}`}</td>
                        <td className={cell}>
                          <span className="inline-flex items-center gap-2">
                            <span
                              className="h-2.5 w-2.5 shrink-0 rounded-full"
                              style={{ backgroundColor: request.statusColor }}
                              aria-hidden="true"
                            />
                            {request.statusTitle}
                          </span>
                        </td>
                        <td className={cell}>{request.item?.quantity ?? ""}</td>
                        <td className={cell}>{Number.isNaN(created.getTime()) ? "" : created.toLocaleDateString(locale)}</td>
                        <td className={`${cell} text-right`}>
                          <Link href={`/${lang}/account/rma/${request.id}`} className="font-semibold text-brand underline">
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

          {(page > 1 || hasNext) && (
            <div className="mt-4 flex items-center justify-between text-sm">
              {page > 1 ? (
                <Link href={`/${lang}/account/rma?page=${page - 1}`} className="font-semibold text-brand underline">
                  {rma.prevPage}
                </Link>
              ) : (
                <span />
              )}
              {hasNext && (
                <Link href={`/${lang}/account/rma?page=${page + 1}`} className="font-semibold text-brand underline">
                  {rma.nextPage}
                </Link>
              )}
            </div>
          )}
        </>
      )}
    </>
  );
}
