// Does the shop have a coupon a customer can type in? (GET /api/tinymind/coupon-status on tinymind-headless)
// The coupon box (cart page, checkout page, cart drawer) is shown only when it does, or when the cart
// already holds a coupon (so it can be removed). Any failure counts as "no coupon", the box stays hidden.
// The answer is kept for a minute, so a coupon created in the admin shows up within about a minute.
export async function hasActiveCoupons() {
  const base = process.env.BAGISTO_URL;
  if (!base) return false;

  try {
    const res = await fetch(`${base}/api/tinymind/coupon-status`, {
      headers: { Accept: "application/json" },
      next: { revalidate: 60 },
    });
    if (!res.ok) return false;

    const json = await res.json();
    return json?.active === true;
  } catch (error) {
    console.error("hasActiveCoupons failed", error.message);
    return false;
  }
}
