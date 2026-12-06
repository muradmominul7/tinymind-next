"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronIcon, ICONS } from "./account-icons";

// The menu of the account area: one box per link with an icon, the name and an arrow; the open page is shaded.
// items: [{ href, label, icon, exact }]. "children" (the log out button) is the last row of the box.
export default function AccountNav({ items, children }) {
  const pathname = usePathname();

  return (
    <nav className="overflow-hidden rounded-xl border border-subtle bg-white">
      <ul className="divide-y divide-subtle">
        {items.map((item) => {
          const Icon = ICONS[item.icon];
          const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);

          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex items-center justify-between gap-3 px-5 py-4 text-lg text-heading hover:bg-secondary ${
                  active ? "bg-secondary" : ""
                }`}
              >
                <span className="flex items-center gap-3">
                  {Icon && <Icon />}
                  {item.label}
                </span>
                <ChevronIcon />
              </Link>
            </li>
          );
        })}
        {children && <li>{children}</li>}
      </ul>
    </nav>
  );
}
