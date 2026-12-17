import { headers } from "next/headers";

// The order guard of the main checkout. The block list, the duplicate-order rule and the rate limit live in
// tinymind-headless (the same rules as the landing pages), so this file only asks it:
//   POST /api/tinymind/order-guard          before the order is placed
//   POST /api/tinymind/order-guard/attach   after it, to save the device hash on the order
// Both are protected by ORDER_GUARD_TOKEN (same value in tinymind-headless/.env).
// If the guard cannot be reached (token missing, server down) the order is NOT stopped: a sale is worth more
// than a missed check. The reason is written to the server console.

const BASE_URL = process.env.BAGISTO_URL;
const TOKEN = process.env.ORDER_GUARD_TOKEN;
const REFUSALS = ["blocked", "duplicate", "rate_limited"];

// Behind Cloudflare the real visitor address is in "cf-connecting-ip" (the last "x-forwarded-for" entry would be
// Cloudflare's own server). Without it (local test) the last entry added by the server in front of the app is used.
async function clientIp() {
  const h = await headers();
  const cloudflare = (h.get("cf-connecting-ip") ?? "").trim();
  if (cloudflare) return cloudflare.slice(0, 64);

  return (h.get("x-forwarded-for") ?? "").split(",").pop().trim().slice(0, 64);
}

// The guard must never keep a customer waiting: after 3 seconds (4 for the save after the order) the order goes on.
async function guardPost(path, body, timeout = 3000) {
  const res = await fetch(`${BASE_URL}/api/tinymind${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      Authorization: `Bearer ${TOKEN}`,
    },
    body: JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(timeout),
  });

  return { status: res.status, body: await res.json().catch(() => null) };
}

function configured() {
  if (BASE_URL && TOKEN) return true;
  console.error("order guard skipped: BAGISTO_URL or ORDER_GUARD_TOKEN is missing in .env.local");
  return false;
}

// Returns { ok: true } to go on, or { ok: false, message } when the order must be stopped.
export async function checkOrderGuard({ lang, phone, deviceHash, productIds }) {
  if (!configured()) return { ok: true };

  try {
    const { status, body } = await guardPost("/order-guard", {
      phone: String(phone ?? "").slice(0, 30),
      client_ip: (await clientIp()) || undefined,
      device_hash: String(deviceHash ?? "").slice(0, 100) || undefined,
      product_ids: productIds.slice(0, 50),
      lang,
    });

    if (status === 200 && body?.ok) return { ok: true };

    if (status === 422 && REFUSALS.includes(body?.error)) {
      return { ok: false, message: String(body.message ?? "") };
    }

    console.error("order guard answered", status, "- order let through");
    return { ok: true };
  } catch (error) {
    console.error("order guard failed - order let through:", error.message);
    return { ok: true };
  }
}

// Called after the order was placed: counts it for the rate limit (only placed orders count) and saves the
// device hash on it. Never throws and never delays the order for long.
export async function attachOrderGuard({ orderId, deviceHash, phone }) {
  const id = Number(orderId);
  if (!Number.isInteger(id) || id < 1) return false;
  if (!configured()) return false;

  try {
    const { status } = await guardPost(
      "/order-guard/attach",
      {
        order_id: id,
        device_hash: String(deviceHash ?? "").slice(0, 100) || undefined,
        phone: String(phone ?? "").slice(0, 30) || undefined,
        client_ip: (await clientIp()) || undefined,
      },
      4000
    );
    if (status !== 200) console.error("order guard attach refused", status);
    return status === 200;
  } catch (error) {
    console.error("order guard attach failed", error.message);
    return false;
  }
}
