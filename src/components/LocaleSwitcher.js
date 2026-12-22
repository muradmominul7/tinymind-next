"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";

// Keeps the current page and swaps only the language part (the first segment) of the address.
// `search` = the part after "?" (order=..&token=.., q=.., ...), kept so that the page shows the same thing in the other language.
function hrefFor(pathname, lang, code, search = "") {
  const parts = (pathname || `/${lang}`).split("/");
  parts[1] = code;
  return parts.join("/") + (search ? `?${search}` : "");
}

// variant "bar" (top bar, wide screens): both languages are shown. The current one is a white pill
// with brand-colored text, the other one is plain white text.
// variant "compact" (phones): a drop down. The button shows the short name of the CURRENT language
// (`shortLabel`), the list shows the full names.
// `codes` = the languages of the Bagisto channel, `labels` = text to show for each code.
export default function LocaleSwitcher(props) {
  // useSearchParams needs a Suspense boundary on pages that are built in advance. Until it is ready
  // (and on the server) the links are the same without the "?..." part.
  return (
    <Suspense fallback={<Switcher {...props} search="" />}>
      <SwitcherWithQuery {...props} />
    </Suspense>
  );
}

function SwitcherWithQuery(props) {
  return <Switcher {...props} search={useSearchParams().toString()} />;
}

// Bengali first, the other languages after it in the channel's order.
function order(codes) {
  return [...codes].sort((a, b) => (a === "bn" ? -1 : b === "bn" ? 1 : 0));
}

function Dropdown({ lang, codes, labels, shortLabel, menuLabel, pathname, search }) {
  const rootRef = useRef(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  // A tap outside, Escape or scrolling the page closes the list.
  useEffect(() => {
    if (!open) return;

    const close = () => setOpen(false);
    const onClick = (event) => {
      if (!rootRef.current?.contains(event.target)) close();
    };
    const onKey = (event) => {
      if (event.key === "Escape") close();
    };

    document.addEventListener("click", onClick);
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", close, { passive: true });
    return () => {
      document.removeEventListener("click", onClick);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", close);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-label={`${menuLabel}: ${labels[lang]}`}
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="flex items-center gap-0.5 rounded-full px-2 py-2 text-sm font-semibold text-heading hover:bg-secondary"
      >
        {shortLabel}
        <svg
          viewBox="0 0 24 24"
          width="14"
          height="14"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          className={`transition-transform ${open ? "rotate-180" : ""}`}
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>

      {open && (
        <ul className="absolute right-0 top-full z-50 mt-2 w-36 rounded-xl border border-subtle bg-white p-1 shadow-lg">
          {order(codes).map((code) => (
            <li key={code}>
              <Link
                href={hrefFor(pathname, lang, code, search)}
                hrefLang={code}
                lang={code}
                aria-current={code === lang ? "true" : undefined}
                onClick={() => setOpen(false)}
                className={`flex items-center justify-between rounded-lg px-3 py-2 text-sm text-heading hover:bg-secondary ${
                  code === lang ? "bg-secondary font-semibold" : ""
                }`}
              >
                {labels[code]}
                {code === lang && <span aria-hidden="true">✓</span>}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Switcher({ lang, codes, labels, shortLabel, menuLabel, variant = "bar", search }) {
  const pathname = usePathname();

  if (variant === "compact") {
    return (
      <Dropdown
        lang={lang}
        codes={codes}
        labels={labels}
        shortLabel={shortLabel}
        menuLabel={menuLabel}
        pathname={pathname}
        search={search}
      />
    );
  }

  const ordered = order(codes);

  return (
    <div className="flex items-center text-sm font-medium">
      {ordered.map((code) =>
        code === lang ? (
          <span
            key={code}
            aria-current="true"
            className="rounded-full bg-white px-3 py-0.5 text-brand"
          >
            {labels[code]}
          </span>
        ) : (
          <Link
            key={code}
            href={hrefFor(pathname, lang, code, search)}
            hrefLang={code}
            className="rounded-full px-3 py-0.5 text-white transition-colors hover:bg-white/15"
          >
            {labels[code]}
          </Link>
        ),
      )}
    </div>
  );
}
