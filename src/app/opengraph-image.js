import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import { getDefaultLocale, getDictionary } from "@/lib/i18n";

// The default picture shown when a page of the site is shared (Facebook, WhatsApp, Messenger).
// A page with its own picture (a product) keeps its own. The logo is public/logo.svg, the same as the header.
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

async function readLogo() {
  try {
    const svg = await readFile(path.join(process.cwd(), "public", "logo.svg"), "utf8");
    const box = svg.match(/viewBox\s*=\s*["']\s*[-\d.]+[\s,]+[-\d.]+[\s,]+([\d.]+)[\s,]+([\d.]+)/i);
    const width = box ? Number(box[1]) : Number((svg.match(/<svg[^>]*\swidth\s*=\s*["']([\d.]+)/i) || [])[1]);
    const height = box ? Number(box[2]) : Number((svg.match(/<svg[^>]*\sheight\s*=\s*["']([\d.]+)/i) || [])[1]);
    const ratio = width > 0 && height > 0 ? width / height : 1;
    return { uri: `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`, ratio };
  } catch {
    return null;
  }
}

export default async function OpenGraphImage() {
  const logo = await readLogo();
  let name = "";

  if (!logo) {
    try {
      name = (await getDictionary(await getDefaultLocale())).site?.name || "";
    } catch {
      name = "";
    }
  }

  // The logo fits inside a 900 x 300 box.
  const logoWidth = logo ? Math.round(Math.min(900, 300 * logo.ratio)) : 0;
  const logoHeight = logo ? Math.round(logoWidth / logo.ratio) : 0;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "#ffffff",
        }}
      >
        <div style={{ display: "flex", flex: 1, alignItems: "center", justifyContent: "center" }}>
          {logo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logo.uri} width={logoWidth} height={logoHeight} alt="" />
          ) : (
            <div style={{ display: "flex", fontSize: 120, fontWeight: 700, color: "#07335a" }}>{name}</div>
          )}
        </div>
        <div style={{ display: "flex", width: "100%", height: 28, background: "#07335a" }} />
      </div>
    ),
    size
  );
}
