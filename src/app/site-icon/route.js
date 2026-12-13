import { brandIcon } from "@/lib/brand-icon";
import { getFaviconPath } from "@/lib/site-content";

// The favicon of the site. The file is the one the shop owner uploads in the Bagisto admin
// (Settings > Channels > Design). /favicon.ico is sent here too (see rewrites in next.config.mjs).
// If there is no uploaded file, or the backend cannot be reached, the simple brand icon is shown instead.
export const dynamic = "force-dynamic";

const BASE_URL = process.env.BAGISTO_URL;
const MAX_BYTES = 1024 * 1024;
const TYPES = { svg: "image/svg+xml", png: "image/png", ico: "image/x-icon", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp", gif: "image/gif" };

function typeFor(path, header) {
  const fromHeader = String(header || "").split(";")[0].trim().toLowerCase();
  if (fromHeader.startsWith("image/")) return fromHeader;
  const ext = path.split("?")[0].split(".").pop().toLowerCase();
  return TYPES[ext] || null;
}

export async function GET() {
  try {
    const path = await getFaviconPath();

    if (path && BASE_URL) {
      const res = await fetch(new URL(path, BASE_URL), { next: { revalidate: 60 } });

      if (res.ok) {
        const type = typeFor(path, res.headers.get("content-type"));
        const body = await res.arrayBuffer();

        if (type && body.byteLength > 0 && body.byteLength <= MAX_BYTES) {
          return new Response(body, {
            headers: {
              "Content-Type": type,
              "Cache-Control": "public, max-age=3600",
              // An SVG is only ever shown as a picture; scripts inside it must never run.
              "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
            },
          });
        }
      }
    }
  } catch (error) {
    console.error("site-icon: could not load the favicon from Bagisto", error.message);
  }

  const fallback = brandIcon(64);
  fallback.headers.set("Cache-Control", "public, max-age=300");
  return fallback;
}
