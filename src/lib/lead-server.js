import { headers } from "next/headers";

const BASE_URL = process.env.BAGISTO_URL;
const TOKEN = process.env.LEAD_API_TOKEN;

// Calls the checkout-lead endpoints of the backend. A failure is only logged: a lead must never disturb the order.
export async function postLead(path, body) {
  if (!BASE_URL || !TOKEN) {
    console.error("lead: BAGISTO_URL or LEAD_API_TOKEN is missing in .env.local");
    return false;
  }

  // The backend hashes the customer's address, so it needs the customer's, not ours.
  // The last entry is the one added by the server in front of the app (same rule as the landing pages).
  const h = await headers();
  const clientIp = (h.get("x-forwarded-for") ?? "").split(",").pop().trim();

  try {
    const res = await fetch(`${BASE_URL}/api/tinymind/checkout-leads/${path}`, {
      method: "POST",
      cache: "no-store",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        "X-Lead-Token": TOKEN,
      },
      body: JSON.stringify({
        ...body,
        client_ip: clientIp.slice(0, 64) || undefined,
        user_agent: (h.get("user-agent") ?? "").slice(0, 300),
      }),
    });

    return res.ok;
  } catch (error) {
    console.error("lead: request failed", error.message);
    return false;
  }
}
