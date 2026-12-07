// The order list and the RMA list of the account pages, with search, a status filter and pages.
// Bagisto's own API cannot do that, so they come from tinymind-headless (POST /api/tinymind/my-orders and
// /api/tinymind/my-returns, AccountListApiController). Needs BAGISTO_URL and ORDER_LINK_TOKEN, as the checkout does.

export const PER_PAGE_CHOICES = [10, 20, 50];

const first = (value) => String(Array.isArray(value) ? value[0] : (value ?? "")).trim();

// The ?q=, ?status=, ?per_page= and ?page= of a list page, cleaned.
export function readListParams(searchParams) {
  const perPage = Number(first(searchParams?.per_page));

  return {
    q: first(searchParams?.q).slice(0, 100),
    status: first(searchParams?.status).slice(0, 40),
    perPage: PER_PAGE_CHOICES.includes(perPage) ? perPage : PER_PAGE_CHOICES[0],
    page: Math.max(1, Math.min(100000, parseInt(first(searchParams?.page), 10) || 1)),
  };
}

// The address of a list page with the chosen search, status, page size and page (defaults are left out).
export function listHref(base, { q, status, perPage, page }) {
  const query = new URLSearchParams();

  if (q) query.set("q", q);
  if (status) query.set("status", status);
  if (perPage && perPage !== PER_PAGE_CHOICES[0]) query.set("per_page", String(perPage));
  if (page && page > 1) query.set("page", String(page));

  const text = query.toString();
  return text ? `${base}?${text}` : base;
}

// Returns { data } or { error: true, expired: true | false }. Never throws.
async function callList(path, token, { q, status, perPage, page }) {
  const base = process.env.BAGISTO_URL;
  const secret = process.env.ORDER_LINK_TOKEN;

  if (!base || !secret) {
    console.error("account list skipped: BAGISTO_URL or ORDER_LINK_TOKEN is missing");
    return { error: true, expired: false };
  }

  try {
    const res = await fetch(`${base}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json", Authorization: `Bearer ${secret}` },
      body: JSON.stringify({ customerToken: token, search: q, status, perPage, page }),
      cache: "no-store",
    });

    const body = await res.json().catch(() => null);

    // 422 "customer": Bagisto no longer accepts the customer's token.
    if (res.status === 422 && body?.reason === "customer") return { error: true, expired: true };
    if (!res.ok || !body?.ok) {
      console.error(`account list ${path} failed`, res.status, body?.reason ?? "");
      return { error: true, expired: false };
    }

    return { data: body };
  } catch (error) {
    console.error(`account list ${path} failed`, error.message);
    return { error: true, expired: false };
  }
}

export const fetchMyOrders = (token, params) => callList("/api/tinymind/my-orders", token, params);
export const fetchMyReturns = (token, params) => callList("/api/tinymind/my-returns", token, params);
