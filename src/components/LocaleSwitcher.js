"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense } from "react";

function GlobeIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18" />
      <path d="M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z" />
    </svg>
  );
}

// Keeps the current page and swaps only the language part (the first segment) of the address.
// `search` = the part after "?" (order=..&token=.., q=.., ...), kept so that the page shows the same thing in the other language.
function hrefFor(pathname, lang, code, search = "") {
  const parts = (pathname || `/${lang}`).split("/");
  parts[1] = code;
  return parts.join("/") + (search ? `?${search}` : "");
}

// variant "bar" (top bar, wide screens): both languages are shown. The current one is a white pill
// with brand-colored text, the other one is plain white text.
// variant "compact" (phones): only the OTHER language is shown, next to a globe icon
// (with more than two languages, the next one in the list).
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

function Switcher({ lang, codes, labels, variant = "bar", search }) {
  const pathname = usePathname();

  if (variant === "compact") {
    const other = codes[(codes.indexOf(lang) + 1) % codes.length];

    return (
      <Link
        href={hrefFor(pathname, lang, other, search)}
        hrefLang={other}
        className="flex items-center gap-1.5 rounded-full px-2 py-2 text-sm font-semibold text-heading hover:bg-secondary"
      >
        <GlobeIcon />
        {labels[other]}
      </Link>
    );
  }

  // Bengali first (left), the other languages after it in the channel's order.
  const ordered = [...codes].sort((a, b) =>
    a === "bn" ? -1 : b === "bn" ? 1 : 0,
  );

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
