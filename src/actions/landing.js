"use server";

import { headers } from "next/headers";

const BASE_URL = process.env.BAGISTO_URL;
const TOKEN = process.env.LANDING_API_TOKEN;
const SLUG = /^[A-Za-z0-9_-]{1,255}$/;

async function post(slug, path, body) {
  if (!SLUG.test(String(slug ?? ""))) return { status: 404, body: null };

  if (!BASE_URL || !TOKEN) {
    console.error("landing: BAGISTO_URL or LANDING_API_TOKEN is missing in .env.local");
    return { status: 500, body: null };
  }

  // The backend counts attempts per customer, so it needs the customer's address, not ours.
  // The last entry is the one added by the server in front of the app (same rule as trackOrder).
  const h = await headers();
  const clientIp = (h.get("x-forwarded-for") ?? "").split(",").pop().trim();

  try {
    const res = await fetch(
      `${BASE_URL}/api/tinymind/landing-pages/${encodeURIComponent(slug)}${path}`,
      {
        method: "POST",
        cache: "no-store",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          "X-Landing-Token": TOKEN,
        },
        body: JSON.stringify({
          ...body,
          client_ip: clientIp.slice(0, 64) || undefined,
          user_agent: (h.get("user-agent") ?? "").slice(0, 300),
        }),
      }
    );

    return { status: res.status, body: await res.json().catch(() => null) };
  } catch (error) {
    console.error("landing: request failed", error.message);
    return { status: 500, body: null };
  }
}

// Places the order. Returns { ok: true, redirect } or { ok: false, message, errors }.
// The texts of every message come from the backend, in the language chosen on the landing page.
export async function placeLandingOrder(slug, payload) {
  const { status, body } = await post(slug, "/checkout", {
    customer_name: String(payload?.customer_name ?? "").slice(0, 255),
    customer_phone: String(payload?.customer_phone ?? "").slice(0, 30),
    customer_address: String(payload?.customer_address ?? "").slice(0, 1000),
    customer_email: String(payload?.customer_email ?? "").slice(0, 255),
    district: String(payload?.district ?? "").slice(0, 20),
    items: payload?.items ?? {},
    website: String(payload?.website ?? ""),
    og_device_hash: String(payload?.og_device_hash ?? "").slice(0, 100),
  });

  if (status === 200 && body?.ok) {
    if (body.honeypot) return { ok: true, redirect: null };

    return {
      ok: true,
      redirect: `/${slug}/thank-you?order=${body.order_id}&token=${body.thank_you_token}`,
    };
  }

  if (status === 422 && body) {
    return { ok: false, message: body.message ?? "", errors: body.errors ?? [], blocked: body.error === "blocked" };
  }

  console.error("placeLandingOrder failed", status);
  return { ok: false, message: "", errors: [], failed: true };
}

// Saves the half-filled form as a lead (debounced in the browser). Failures are ignored on purpose.
export async function captureLandingLead(slug, payload) {
  await post(slug, "/capture", {
    session_key: String(payload?.session_key ?? "").slice(0, 100),
    phone: String(payload?.phone ?? "").slice(0, 30),
    first_name: String(payload?.first_name ?? "").slice(0, 255),
    address: String(payload?.address ?? "").slice(0, 1000),
    district: String(payload?.district ?? "").slice(0, 100),
    cart_items: Array.isArray(payload?.cart_items) ? payload.cart_items.slice(0, 20) : [],
    cart_total: Number(payload?.cart_total) || 0,
    fbp: String(payload?.fbp ?? "").slice(0, 255),
    fbc: String(payload?.fbc ?? "").slice(0, 255),
    ga_client_id: String(payload?.ga_client_id ?? "").slice(0, 100),
  });

  return { ok: true };
}
