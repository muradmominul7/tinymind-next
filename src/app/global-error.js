"use client";

import { ERROR_TEXTS } from "@/lib/error-texts";
import { fontVariables } from "@/lib/fonts";
import { useEffect } from "react";
import "./globals.css";

// The last safety net: shown when the root layout itself fails (so no header, footer or tracking is
// available). It replaces the whole page, so it brings its own <html> and <body>. The language is not known
// here, so the text is shown in every language of src/dictionaries/error-pages.
const entries = Object.entries(ERROR_TEXTS);

export default function GlobalError({ error, reset }) {
  useEffect(() => {
    console.error("GlobalError", error);
  }, [error]);

  return (
    <html lang={entries[0][0]} className={fontVariables}>
      <body className="min-h-screen bg-page text-body antialiased">
        <main className="mx-auto flex min-h-screen max-w-xl flex-col items-center justify-center gap-10 px-4 py-16 text-center">
          {entries.map(([code, t], index) => (
            <section
              key={code}
              lang={code}
              className={index > 0 ? "border-t border-subtle pt-10" : undefined}
            >
              <h1 className="text-2xl font-bold text-heading md:text-3xl">{t.error.title}</h1>
              <p className="mt-3 text-lg">{t.error.text}</p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => reset()}
                  className="rounded-full bg-brand px-6 py-3 font-semibold text-white transition-colors hover:bg-brand-alt"
                >
                  {t.error.retry}
                </button>
                <a
                  href="/"
                  className="rounded-full bg-secondary px-6 py-3 font-semibold text-brand transition-colors hover:bg-subtle"
                >
                  {t.error.home}
                </a>
              </div>
            </section>
          ))}
        </main>
      </body>
    </html>
  );
}
