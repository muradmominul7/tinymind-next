"use client";

import { ERROR_TEXTS, langFromPath } from "@/lib/error-texts";
import Link from "next/link";
import { usePathname } from "next/navigation";

const primary =
  "rounded-full bg-brand px-6 py-3 font-semibold text-white transition-colors hover:bg-brand-alt";
const secondary =
  "rounded-full bg-secondary px-6 py-3 font-semibold text-brand transition-colors hover:bg-subtle";

// The not-found and error pages of the storefront. Inside a language they appear within the normal header and
// footer, in that language. The language is read from the address, so the page needs no data from the backend.
// If the first part of the address has no text file here (for example /xyz/a/b, where "xyz" is no language),
// every language is shown, one below the other, and the links go to "/".
// kind = "notFound" or "error".
export default function ErrorView({ kind, onRetry }) {
  const lang = langFromPath(usePathname());
  const known = Boolean(ERROR_TEXTS[lang]);
  const codes = known ? [lang] : Object.keys(ERROR_TEXTS);
  const home = known ? `/${lang}` : "/";

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col items-center gap-10 px-4 py-16 text-center">
      {codes.map((code, index) => {
        const text = ERROR_TEXTS[code][kind];

        return (
          <section
            key={code}
            lang={code}
            className={`flex w-full flex-col items-center ${index > 0 ? "border-t border-subtle pt-10" : ""}`}
          >
            {index === 0 && text.code && (
              <p className="mb-4 rounded-full bg-accent px-5 py-1 font-display text-3xl font-bold text-brand">
                {text.code}
              </p>
            )}
            <h1 className="text-2xl font-bold text-heading md:text-3xl">{text.title}</h1>
            <p className="mt-3 text-lg">{text.text}</p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              {onRetry && (
                <button type="button" onClick={onRetry} className={primary}>
                  {text.retry}
                </button>
              )}
              {known ? (
                <Link href={home} className={onRetry ? secondary : primary}>
                  {text.home}
                </Link>
              ) : (
                // Leaving the bare layout (no language): a full page load, so the real layout (with the
                // tracking scripts) is rendered by the server and not rebuilt in the browser.
                <a href={home} className={onRetry ? secondary : primary}>
                  {text.home}
                </a>
              )}
              {known && text.shop && (
                <Link href={`${home}/shop`} className={secondary}>
                  {text.shop}
                </Link>
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
}
