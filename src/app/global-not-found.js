import { ERROR_TEXTS } from "@/lib/error-texts";
import { fontVariables } from "@/lib/fonts";
import "./globals.css";

// The 404 page for addresses that match no route at all (for example /ভুল-ঠিকানা/a/b), and for a
// first segment that is neither a language nor a landing page. No language is known here, and the backend
// must not be needed, so the text is shown in every language of src/dictionaries/error-pages.
// Needs experimental.globalNotFound in next.config.mjs.
const entries = Object.entries(ERROR_TEXTS);

export const metadata = {
  title: entries.map(([, t]) => t.notFound.title).join(" | "),
};

export default function GlobalNotFound() {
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
              {index === 0 && (
                <p className="mb-4 inline-block rounded-full bg-accent px-5 py-1 font-display text-3xl font-bold text-brand">
                  {t.notFound.code}
                </p>
              )}
              <h1 className="text-2xl font-bold text-heading md:text-3xl">{t.notFound.title}</h1>
              <p className="mt-3 text-lg">{t.notFound.text}</p>
              <a
                href="/"
                className="mt-6 inline-block rounded-full bg-brand px-6 py-3 font-semibold text-white transition-colors hover:bg-brand-alt"
              >
                {t.notFound.home}
              </a>
            </section>
          ))}
        </main>
      </body>
    </html>
  );
}
