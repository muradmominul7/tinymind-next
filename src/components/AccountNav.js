"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

// The links of the account area. The one for the page that is open is highlighted.
// items: [{ href, label, exact }]
export default function AccountNav({ items }) {
  const pathname = usePathname();

  return (
    <nav className="flex flex-col gap-1">
      {items.map((item) => {
        const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);

        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`rounded-lg px-3 py-2 text-base ${
              active ? "bg-brand font-semibold text-white" : "text-heading hover:bg-secondary"
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
