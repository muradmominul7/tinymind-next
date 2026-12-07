import { getDefaultLocale, getDictionary } from "@/lib/i18n";

// Web app manifest: what a phone shows when the visitor adds the site to the home screen.
// Name and description come from the language files of the default language (set in Bagisto admin).
export default async function manifest() {
  let lang = "en";
  let name = "TinyMind";
  let description = "";

  try {
    lang = await getDefaultLocale();
    const t = await getDictionary(lang);
    name = t.site?.name || name;
    description = t.site?.description || "";
  } catch (error) {
    console.error("manifest: could not load the site texts", error);
  }

  return {
    name,
    short_name: name,
    description,
    lang,
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#07335a",
    icons: [
      { src: "/pwa-icon/192", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/pwa-icon/512", sizes: "512x512", type: "image/png", purpose: "any" },
    ],
  };
}
