import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import AccountPageHeader from "@/components/AccountPageHeader";
import RmaMessageForm from "@/components/RmaMessageForm";
import { loadApi, pick } from "@/lib/account";
import { changeReturnAction } from "@/actions/rma";
import { getAuthTexts } from "@/lib/auth-texts";
import { getCustomerToken, listItems } from "@/lib/customer";
import { isLocale } from "@/lib/i18n";
import { readReturn, statusName } from "@/lib/rma";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }) {
  const { lang } = await params;
  if (!(await isLocale(lang))) return {};

  return { title: (await getAuthTexts(lang)).rma.detailTitle };
}

const card = "rounded-xl border border-subtle bg-white p-5";
const row = "grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-4 border-b border-subtle py-3 text-sm last:border-0";

// A button that changes the request (cancel, close, reopen).
function ActionButton({ lang, id, action, text, danger }) {
  return (
    <form action={changeReturnAction}>
      <input type="hidden" name="lang" value={lang} />
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="action" value={action} />
      <button
        type="submit"
        className={`rounded-lg px-4 py-2.5 text-sm font-semibold ${
          danger ? "border border-red-300 text-red-700 hover:bg-red-50" : "bg-brand text-white"
        }`}
      >
        {text}
      </button>
    </form>
  );
}

export default async function RmaDetailPage({ params, searchParams }) {
  const { lang, id } = await params;
  const { done } = await searchParams;
  if (!(await isLocale(lang))) notFound();
  if (!/^\d+$/.test(id)) notFound();

  const token = await getCustomerToken();
  if (!token) redirect(`/${lang}/login`);

  const [result, messagesResult] = await Promise.all([
    loadApi(`/returns/${id}`, token, lang),
    loadApi(`/return-messages?return_id=${id}`, token, lang),
  ]);

  if (result.error?.status === 401 || messagesResult.error?.status === 401) redirect(`/api/auth/reset?lang=${lang}`);
  // Not found, or a request of somebody else: Bagisto only gives a customer their own requests.
  if ([403, 404].includes(result.error?.status)) notFound();

  const { rma } = await getAuthTexts(lang);
  const back = (
    <Link href={`/${lang}/account/rma`} className="text-sm font-semibold text-brand underline">
      {rma.backToList}
    </Link>
  );

  if (result.error) {
    return (
      <>
        <AccountPageHeader title={rma.detailTitle}>{back}</AccountPageHeader>
        <p className="text-sm text-body">{rma.loadFailed}</p>
      </>
    );
  }

  const request = readReturn(result.data);
  const locale = lang === "bn" ? "bn-BD" : "en-US";
  const when = (value) => {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? "" : date.toLocaleString(locale, { dateStyle: "medium", timeStyle: "short" });
  };

  // Bagisto sends the newest message first; a conversation reads from the oldest.
  const messages = messagesResult.error
    ? []
    : listItems(messagesResult.data)
        .map((entry) => ({
          id: String(entry.id ?? ""),
          text: String(entry.message ?? ""),
          fromStore: pick(entry, "isAdmin", "is_admin") === true,
          at: String(pick(entry, "createdAt", "created_at") ?? ""),
          file: String(pick(entry, "attachmentUrl", "attachment_url") ?? ""),
        }))
        .reverse();

  const notice = {
    created: rma.created,
    cancel: rma.canceled,
    close: rma.closed,
    reopen: rma.reopened,
    message: rma.messageSent,
    failed: rma.actionFailed,
  }[done];

  const item = request.item;

  return (
    <>
      <AccountPageHeader title={`${rma.detailTitle} #${request.id}`}>{back}</AccountPageHeader>

      {notice && (
        <p
          role="status"
          className={`mb-4 rounded-lg px-3 py-2 text-sm ${
            done === "failed" ? "bg-red-50 text-red-700" : "bg-green-50 text-green-800"
          }`}
        >
          {notice}
        </p>
      )}

      <section className={card}>
        <div className="mb-3 flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-2 rounded-full bg-secondary px-3 py-1 text-sm font-semibold text-heading">
            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: request.statusColor }} aria-hidden="true" />
            {statusName(request.statusId, request.statusTitle, rma.statusNames)}
          </span>
          {request.createdAt && <span className="text-sm text-body">{when(request.createdAt)}</span>}
        </div>

        <dl>
          {request.orderId && (
            <div className={row}>
              <dt className="text-heading">{rma.orderRef}</dt>
              <dd className="text-body">
                <Link href={`/${lang}/account/orders/${request.orderId}`} className="font-semibold text-brand underline">
                  #{request.orderNumber || request.orderId}
                </Link>
              </dd>
            </div>
          )}
          {item && (
            <>
              <div className={row}>
                <dt className="text-heading">{rma.product}</dt>
                <dd className="text-body">
                  {item.name}
                  {item.sku && <span className="block text-xs">{item.sku}</span>}
                </dd>
              </div>
              <div className={row}>
                <dt className="text-heading">{rma.quantity}</dt>
                <dd className="text-body">{item.quantity}</dd>
              </div>
              <div className={row}>
                <dt className="text-heading">{rma.resolution}</dt>
                <dd className="text-body">{rma.resolutionTypes[item.resolution] ?? item.resolution}</dd>
              </div>
              {item.reason && (
                <div className={row}>
                  <dt className="text-heading">{rma.reason}</dt>
                  <dd className="text-body">{item.reason}</dd>
                </div>
              )}
            </>
          )}
          {request.condition && (
            <div className={row}>
              <dt className="text-heading">{rma.condition}</dt>
              <dd className="text-body">{rma.conditions[request.condition] ?? request.condition}</dd>
            </div>
          )}
          {request.information && (
            <div className={row}>
              <dt className="text-heading">{rma.information}</dt>
              <dd className="whitespace-pre-line break-words text-body">{request.information}</dd>
            </div>
          )}
          {request.custom.map((field) => (
            <div key={field.label} className={row}>
              <dt className="text-heading">{field.label}</dt>
              <dd className="break-words text-body">{field.value}</dd>
            </div>
          ))}
        </dl>

        {(request.canClose || request.canReopen) && (
          <div className="mt-5 flex flex-wrap gap-3">
            {request.canClose && <ActionButton lang={lang} id={request.id} action="close" text={rma.closeRequest} />}
            {request.canClose && <ActionButton lang={lang} id={request.id} action="cancel" text={rma.cancelRequest} danger />}
            {request.canReopen && !request.isExpired && (
              <ActionButton lang={lang} id={request.id} action="reopen" text={rma.reopenRequest} />
            )}
          </div>
        )}
        {request.canReopen && request.isExpired && <p className="mt-4 text-sm text-body">{rma.expired}</p>}
      </section>

      <section className={`${card} mt-6`}>
        <h2 className="mb-4 text-lg font-semibold text-heading">{rma.messages}</h2>

        {messages.length === 0 ? (
          <p className="mb-4 text-sm text-body">{rma.noMessages}</p>
        ) : (
          <ul className="mb-5 space-y-3">
            {messages.map((message) => (
              <li
                key={message.id}
                className={`max-w-[85%] rounded-xl px-4 py-3 text-sm ${
                  message.fromStore ? "bg-secondary text-heading" : "ml-auto bg-brand/10 text-heading"
                }`}
              >
                <p className="mb-1 text-xs text-body">
                  {message.fromStore ? rma.fromStore : rma.fromYou} · {when(message.at)}
                </p>
                <p className="whitespace-pre-line break-words">{message.text}</p>
                {message.file.startsWith("http") && (
                  <a href={message.file} target="_blank" rel="noopener noreferrer" className="mt-1 inline-block font-semibold text-brand underline">
                    {rma.attachment}
                  </a>
                )}
              </li>
            ))}
          </ul>
        )}

        <RmaMessageForm lang={lang} labels={rma} id={request.id} />
      </section>
    </>
  );
}
