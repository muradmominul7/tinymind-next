import Image from "next/image";

// Product, category and banner pictures go through Next.js image optimization (smaller sizes, WebP, lazy loading).
// Only pictures from the Bagisto address (BAGISTO_URL) can be optimized; next.config.mjs puts its host name
// into NEXT_PUBLIC_IMAGE_HOST. A picture from any other address is shown as it is, so it never breaks the page.
const HOST = process.env.NEXT_PUBLIC_IMAGE_HOST;

function canOptimize(src) {
  if (typeof src !== "string" || !src) return false;
  if (src.startsWith("data:")) return false;
  if (src.startsWith("/") && !src.startsWith("//")) return true;
  try {
    return Boolean(HOST) && new URL(src).hostname === HOST;
  } catch {
    return false;
  }
}

export default function Photo({ src, alt = "", ...props }) {
  if (!src) return null;
  return <Image src={src} alt={alt} unoptimized={!canOptimize(src)} {...props} />;
}
