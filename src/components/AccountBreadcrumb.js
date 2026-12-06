"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronIcon } from "./account-icons";

// Home > My account > the open page. The name of the open page is the label of the menu item that matches the address.
export default function AccountBreadcrumb({ lang, items, labels }) {
  const pathname = usePathname();
  const current = items.find((item) => (item.exact ? pathname === item.href : pathname.startsWith(item.href)));

  const link = "text-heading hover:underline";

  return (
    <nav aria-label="breadcrumb" className="mb-8 mt-2">
      <ol className="flex flex-wrap items-center gap-2 text-base">
        <li>
          <Link href={`/${lang}`} className={link}>
            {labels.home}
          </Link>
        </li>
        <li aria-hidden="true">
          <ChevronIcon width={16} height={16} />
        </li>
        <li>
          <Link href={`/${lang}/account`} className={link}>
            {labels.account}
          </Link>
        </li>
        {current && (
          <>
            <li aria-hidden="true">
              <ChevronIcon width={16} height={16} />
            </li>
            <li aria-current="page" className="text-body">
              {current.label}
            </li>
          </>
        )}
      </ol>
    </nav>
  );
}
