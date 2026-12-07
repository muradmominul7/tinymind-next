import { brandIcon } from "@/lib/brand-icon";

// /pwa-icon/192 and /pwa-icon/512: the home-screen icons listed in the web app manifest (app/manifest.js).
export async function GET(request, { params }) {
  const { size } = await params;
  return brandIcon(size === "512" ? 512 : 192);
}
