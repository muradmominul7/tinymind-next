// The thank-you page of an order placed through the normal checkout (not a landing page).
// The data comes from tinymind-headless (packages/Webkul/LandingPage, OrderThankYouApiController) and has the
// same shape as the landing page thank-you data, so the same component shows it. Protected by LANDING_API_TOKEN.
// Server-side only: the token never reaches the browser. Every function returns null on any problem, so the
// order itself is never affected: without the details the page simply shows its short version.

const BASE_URL = process.env.BAGISTO_URL;
const TOKEN = process.env.LANDING_API_TOKEN;

async function call(path, options = {}) {
  if (!BASE_URL || !TOKEN) {
    console.error("order thank-you: BAGISTO_URL or LANDING_API_TOKEN is missing in .env.local");
    return null;
  }

  try {
    const res = await fetch(`${BASE_URL}/api/tinymind/order-thank-you${path}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(6000),
      ...options,
      headers: {
        Accept: "application/json",
        "X-Landing-Token": TOKEN,
        ...(options.headers ?? {}),
      },
    });

    if (res.status === 404) return null;
    if (!res.ok) {
      console.error("order thank-you: backend answered", res.status, path.split("?")[0]);
      return null;
    }

    return await res.json();
  } catch (error) {
    console.error("order thank-you: request failed", error.message);
    return null;
  }
}

// The signed token that lets the visitor see this one order's details on the thank-you page.
export async function createThankYouToken(orderId) {
  const id = Number(orderId);
  if (!Number.isInteger(id) || id < 1) return null;

  const answer = await call("/token", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ order_id: id }),
  });

  return /^[a-f0-9]{64}$/.test(String(answer?.token ?? "")) ? answer.token : null;
}

// The details of one order. Needs the signed token from createThankYouToken.
export async function getOrderThankYou(lang, order, token) {
  if (!["bn", "en"].includes(lang)) return null;
  if (!/^\d{1,12}$/.test(String(order ?? ""))) return null;
  if (!/^[a-f0-9]{64}$/.test(String(token ?? ""))) return null;

  return call(`?order=${order}&token=${token}&lang=${lang}`);
}
