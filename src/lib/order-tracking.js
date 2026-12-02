import { cookies, headers } from "next/headers";

// After an order is placed, the browser data that Meta and Google need to match the later Purchase event
// (the _fbp, _fbc and _ga cookies, the visitor's IP address and browser, the page) is sent to tinymind-headless
// (POST /api/tinymind/order-tracking, protected by TRACKING_API_TOKEN) and saved with the order.
// Needed because the order is placed from this server, not from the visitor's browser.
// Never throws and never delays the order for long: a failure only means a weaker match.

const BASE_URL = process.env.BAGISTO_URL;
const TOKEN = process.env.TRACKING_API_TOKEN;

export async function saveOrderTracking({ orderId, lang }) {
  const id = Number(orderId);
  if (!Number.isInteger(id) || id < 1) return false;

  if (!BASE_URL || !TOKEN) {
    console.error("order tracking skipped: BAGISTO_URL or TRACKING_API_TOKEN is missing in .env.local");
    return false;
  }

  try {
    const jar = await cookies();
    const h = await headers();

    // _ga looks like GA1.1.1234567890.1700000000: the client id is the last two parts.
    const ga = (jar.get("_ga")?.value ?? "").split(".");
    const gaClientId = ga.length >= 4 ? `${ga[2]}.${ga[3]}` : "";

    // The last entry is the one added by the server in front of the app (same rule as trackOrder).
    const clientIp = (h.get("x-forwarded-for") ?? "").split(",").pop().trim();

    const host = h.get("x-forwarded-host") ?? h.get("host") ?? "";
    const proto = h.get("x-forwarded-proto") ?? (process.env.NODE_ENV === "production" ? "https" : "http");

    const res = await fetch(`${BASE_URL}/api/tinymind/order-tracking`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Authorization: `Bearer ${TOKEN}`,
      },
      body: JSON.stringify({
        order_id: id,
        fbp: (jar.get("_fbp")?.value ?? "").slice(0, 255) || undefined,
        fbc: (jar.get("_fbc")?.value ?? "").slice(0, 255) || undefined,
        ga_client_id: gaClientId.slice(0, 100) || undefined,
        client_ip: clientIp.slice(0, 64) || undefined,
        user_agent: (h.get("user-agent") ?? "").slice(0, 300) || undefined,
        source_url: host ? `${proto}://${host}/${lang}/checkout`.slice(0, 500) : undefined,
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(4000),
    });

    if (!res.ok) {
      console.error("order tracking refused", res.status);
      return false;
    }

    return true;
  } catch (error) {
    console.error("order tracking failed", error.message);
    return false;
  }
}
