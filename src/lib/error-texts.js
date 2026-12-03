// Texts of the error, not-found and loading pages (src/dictionaries/error-pages/*.json).
// These pages must work even when Bagisto is unreachable, so they use only the files in this project
// (no call to the backend). A language without a file here uses the English file, as getDictionary does.
import bn from "@/dictionaries/error-pages/bn.json";
import en from "@/dictionaries/error-pages/en.json";

export const ERROR_TEXTS = { bn, en };

export function errorTexts(lang) {
  return ERROR_TEXTS[lang] ?? ERROR_TEXTS.en;
}

// "/bn/some/page" -> "bn"
export function langFromPath(pathname) {
  return String(pathname ?? "").split("/")[1] ?? "";
}
