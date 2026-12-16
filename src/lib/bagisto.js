const BASE_URL = process.env.BAGISTO_URL;
const STOREFRONT_KEY = process.env.BAGISTO_STOREFRONT_KEY;

// How long one call to the backend may take before it is given up (milliseconds).
const READ_TIMEOUT_MS = 12000;
const WRITE_TIMEOUT_MS = 20000;

// Pauses before the 1st and 2nd repeat of a failed call.
const RETRY_DELAYS_MS = [300, 900];

// Answers that mean "the backend had a short problem, try again".
const RETRY_STATUSES = new Set([429, 500, 502, 503, 504]);

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// When the backend cannot reach its own database it can answer 403 with the database error in the body.
// That is a short problem, not a real "forbidden", so it is treated like a 5xx.
function isBackendDatabaseError(status, detail) {
  return (
    status === 403 &&
    /SQLSTATE|Access denied|Connection refused|too many connections/i.test(String(detail ?? ""))
  );
}

// Server-side only. The storefront key never reaches the browser.
// `revalidate` = how many seconds Next.js may reuse a cached API answer (0 = never).
// `retries` = how many times a failed call may be repeated (default: 2 for reads, 0 for everything else,
// because repeating a write could do it twice). Pass it only for calls that are safe to repeat.
export async function bagistoRequest(
  path,
  { locale, revalidate = 60, headers = {}, retries, ...options } = {}
) {
  if (!BASE_URL || !STOREFRONT_KEY) {
    throw new Error("BAGISTO_URL or BAGISTO_STOREFRONT_KEY is missing in .env.local");
  }

  const method = String(options.method || "GET").toUpperCase();
  const isRead = method === "GET";
  const maxRetries = Math.min(
    Number.isInteger(retries) ? retries : isRead ? RETRY_DELAYS_MS.length : 0,
    RETRY_DELAYS_MS.length
  );
  const timeout = isRead ? READ_TIMEOUT_MS : WRITE_TIMEOUT_MS;

  let lastError;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    if (attempt > 0) {
      console.warn(`Bagisto API retry ${attempt}/${maxRetries} on ${path}`);
      await wait(RETRY_DELAYS_MS[attempt - 1]);
    }

    let res;
    try {
      res = await fetch(`${BASE_URL}/api/shop${path}`, {
        ...options,
        signal: options.signal ?? AbortSignal.timeout(timeout),
        next: { revalidate },
        headers: {
          Accept: "application/json",
          "X-STOREFRONT-KEY": STOREFRONT_KEY,
          ...(locale ? { "X-Locale": locale } : {}),
          ...headers,
        },
      });
    } catch (cause) {
      // No answer at all: connection problem or timeout.
      const reason = cause?.name === "TimeoutError" ? "timeout" : cause?.message || "network error";
      lastError = new Error(`Bagisto API unreachable on ${path}: ${reason}`);
      lastError.detail = null;
      continue;
    }

    if (res.ok) return res;

    const error = new Error(`Bagisto API error ${res.status} on ${path}`);
    error.status = res.status;
    // The API explains failures in the body ("Cart is empty", ...). Kept for server logs only.
    try {
      const body = await res.json();
      error.detail = body?.detail ?? body?.message ?? null;
    } catch {
      error.detail = null;
    }
    lastError = error;

    const shortProblem =
      RETRY_STATUSES.has(res.status) || isBackendDatabaseError(res.status, error.detail);
    if (attempt < maxRetries && shortProblem) continue;
    throw error;
  }

  throw lastError;
}

export async function bagistoFetch(path, options) {
  const res = await bagistoRequest(path, options);
  return res.json();
}

// For list endpoints: returns the items plus the paging numbers from the response headers.
export async function bagistoList(path, options) {
  const res = await bagistoRequest(path, options);
  const json = await res.json();
  const num = (name) => {
    const v = Number(res.headers.get(name));
    return Number.isFinite(v) && v > 0 ? v : null;
  };

  return {
    items: Array.isArray(json) ? json : json?.member || [],
    total: num("X-Total-Count"),
    totalPages: num("X-Total-Pages"),
  };
}
