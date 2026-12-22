import { NextResponse } from "next/server";
import { isLocale } from "@/lib/i18n";

// Passes a search with no result on to Bagisto, which checks it again before saving it.
export async function POST(request) {
  try {
    const { term, lang } = await request.json();

    if (typeof term === "string" && term.trim().length >= 2 && (await isLocale(lang))) {
      await fetch(`${process.env.BAGISTO_URL}/api/tinymind/search-miss`, {
        method: "POST",
        headers: { Accept: "application/json", "Content-Type": "application/json" },
        body: JSON.stringify({ term: term.trim().slice(0, 100), locale: lang }),
        cache: "no-store",
        signal: AbortSignal.timeout(10000),
      });
    }
  } catch (error) {
    console.error("search miss report failed", error.message);
  }

  return new NextResponse(null, { status: 204 });
}
