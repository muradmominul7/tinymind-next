"use server";

import { postLead } from "@/lib/lead-server";

// Saves the half-filled checkout form as a lead (the browser waits until the customer stops typing).
export async function captureCheckoutLead(payload) {
  await postLead("capture", {
    session_key: String(payload?.session_key ?? "").slice(0, 100),
    phone: String(payload?.phone ?? "").slice(0, 30),
    email: String(payload?.email ?? "").slice(0, 255),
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
