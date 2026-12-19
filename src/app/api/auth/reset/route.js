import { clearCustomerCookies } from "@/lib/customer";
import { isLocale } from "@/lib/i18n";
import { getSiteUrl } from "@/lib/seo";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

// The account page sends people here when Bagisto no longer accepts their token (it expired,
// or the customer was deleted): the sign in cookies are removed and the person lands on the sign in page.
// The redirect is built from SITE_URL, not request.url, because behind the hosting proxy
// request.url holds the internal address (localhost:3000), not the public domain.
export async function GET(request) {
  const requested = new URL(request.url).searchParams.get("lang");
  const lang = (await isLocale(requested)) ? requested : "en";

  clearCustomerCookies(await cookies());
  return NextResponse.redirect(new URL(`/${lang}/login`, getSiteUrl()));
}
