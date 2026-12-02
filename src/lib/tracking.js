// Meta Pixel and GA4 ids of the whole storefront. They are not typed here: they come from tinymind-headless
// (GET /api/tinymind/tracking-config, read from META_PIXEL_ID and GA4_MEASUREMENT_ID in its .env),
// so the shop has one place for them. Server-side only.
// If the backend cannot be reached the answer is empty: the shop opens normally, just without tracking.

const BASE_URL = process.env.BAGISTO_URL;
const REVALIDATE_SECONDS = 300;
const ID = /^[A-Za-z0-9_-]{3,40}$/;

export async function getTrackingConfig() {
  const empty = { pixelId: "", ga4Id: "" };
  if (!BASE_URL) return empty;

  try {
    const res = await fetch(`${BASE_URL}/api/tinymind/tracking-config`, {
      headers: { Accept: "application/json" },
      next: { revalidate: REVALIDATE_SECONDS },
    });
    if (!res.ok) return empty;

    const body = await res.json();

    return {
      pixelId: ID.test(body?.meta_pixel_id ?? "") ? body.meta_pixel_id : "",
      ga4Id: ID.test(body?.ga4_measurement_id ?? "") ? body.ga4_measurement_id : "",
    };
  } catch (error) {
    console.error("getTrackingConfig failed", error.message);
    return empty;
  }
}
