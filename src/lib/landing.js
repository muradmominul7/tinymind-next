// Landing pages are built in the Bagisto admin (Landing Pages) and shown by this app at /{slug}.
// The data comes from tinymind-headless (packages/Webkul/LandingPage), protected by LANDING_API_TOKEN.
// Server-side only: the token never reaches the browser.

const BASE_URL = process.env.BAGISTO_URL;
const TOKEN = process.env.LANDING_API_TOKEN;
const SLUG = /^[A-Za-z0-9_-]{1,255}$/;

async function call(path, { revalidate = 0 } = {}) {
  if (!BASE_URL || !TOKEN) {
    console.error("landing: BAGISTO_URL or LANDING_API_TOKEN is missing in .env.local");
    return null;
  }

  try {
    const res = await fetch(`${BASE_URL}/api/tinymind/landing-pages${path}`, {
      headers: { Accept: "application/json", "X-Landing-Token": TOKEN },
      ...(revalidate ? { next: { revalidate } } : { cache: "no-store" }),
    });

    if (res.status === 404) return null;
    if (!res.ok) {
      console.error("landing: backend answered", res.status, path);
      return null;
    }

    return await res.json();
  } catch (error) {
    console.error("landing: request failed", error.message);
    return null;
  }
}

// The published landing page with this slug, or null (then the address is simply a 404).
// Stock and prices are reused for 30 seconds; the order itself is checked again on the server.
export async function getLandingPage(slug) {
  if (!SLUG.test(String(slug ?? ""))) return null;

  return call(`/${encodeURIComponent(slug)}`, { revalidate: 30 });
}

// The thank-you data of one order. Needs the signed token that the checkout returned.
export async function getLandingThankYou(slug, order, token) {
  if (!SLUG.test(String(slug ?? ""))) return null;
  if (!/^\d{1,12}$/.test(String(order ?? ""))) return null;
  if (!/^[a-f0-9]{40}$/.test(String(token ?? ""))) return null;

  return call(
    `/${encodeURIComponent(slug)}/thank-you?order=${order}&token=${token}`
  );
}
