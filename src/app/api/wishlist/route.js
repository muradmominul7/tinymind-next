import { NextResponse } from "next/server";
import { getCustomerToken } from "@/lib/customer";
import { fetchWishlistIds } from "@/lib/wishlist";

// The product ids on the wishlist of the signed-in customer, for the hearts on cards and product pages.
export async function GET(request) {
  const headers = { "Cache-Control": "private, no-store" };
  const token = await getCustomerToken();

  if (!token) return NextResponse.json({ signedIn: false, ids: [] }, { headers });

  const lang = new URL(request.url).searchParams.get("lang") ?? undefined;

  try {
    return NextResponse.json({ signedIn: true, ids: await fetchWishlistIds(token, lang) }, { headers });
  } catch (error) {
    console.error("wishlist ids failed", error.status ?? "", error.message);
    return NextResponse.json({ signedIn: error.status !== 401, ids: [], failed: true }, { headers });
  }
}
