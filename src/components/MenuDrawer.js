"use client";

import { openCartDrawer } from "@/lib/cart-drawer-events";
import { CART_EVENT } from "@/lib/cart-events";
import { MENU_STATE, MENU_TOGGLE } from "@/lib/menu-events";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { BagIcon, TruckIcon } from "./icons";

// One category of the phone menu. A category with sub-categories has a small arrow button that opens
// and closes its list (sub-categories can have their own sub-categories). The name is always a link.
function MenuItem({ item, labels, onNavigate, depth = 0 }) {
  const [expanded, setExpanded] = useState(false);
  const hasChildren = item.children?.length > 0;

  return (
    <li>
      <div className="flex items-center">
        <Link
          href={item.href}
          onClick={onNavigate}
          className={`block flex-1 py-3 hover:text-brand-alt ${
            depth === 0 ? "px-1 text-base font-medium text-heading" : "pr-2 text-base text-body"
          }`}
        >
          {item.name}
        </Link>
        {hasChildren && (
          <button
            type="button"
            aria-expanded={expanded}
            aria-label={`${expanded ? labels.collapse : labels.expand}: ${item.name}`}
            onClick={() => setExpanded((value) => !value)}
            className="flex h-11 w-11 shrink-0 items-center justify-center text-heading"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
              className={`h-5 w-5 transition-transform ${expanded ? "rotate-180" : ""}`}
            >
              <path d="m6 9 6 6 6-6" />
            </svg>
          </button>
        )}
      </div>

      {hasChildren && expanded && (
        <ul className="ml-3 border-l border-subtle pl-3">
          {item.children.map((child) => (
            <MenuItem key={child.id} item={child} labels={labels} onNavigate={onNavigate} depth={depth + 1} />
          ))}
        </ul>
      )}
    </li>
  );
}

// Phone menu panel. It opens right under the header (the header stays visible), with the Cart (with the
// number of items) and Track order buttons first and then every category with its sub-categories.
// Sign in / Sign up live in the header's profile icon. It slides in from the left edge and slides back out to it.
export default function MenuDrawer({ lang, labels, items }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [top, setTop] = useState(0); // where the header ends, in px from the top of the screen
  const [count, setCount] = useState(0); // items in the cart

  useEffect(() => {
    const onToggle = () => setOpen((value) => !value);
    window.addEventListener(MENU_TOGGLE, onToggle);
    return () => window.removeEventListener(MENU_TOGGLE, onToggle);
  }, []);

  // The item count comes from the plain "cart_count" cookie, then follows cart events (same as CartLink).
  useEffect(() => {
    const match = document.cookie.match(/(?:^|; )cart_count=(\d+)/);
    setCount(match ? Number(match[1]) : 0);

    const onChange = (event) => setCount(Number(event.detail) || 0);
    window.addEventListener(CART_EVENT, onChange);
    return () => window.removeEventListener(CART_EVENT, onChange);
  }, []);

  // Moving to another page closes the menu.
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    window.dispatchEvent(new CustomEvent(MENU_STATE, { detail: open }));
    if (!open) return;

    const measure = () => {
      const header = document.querySelector(".hdr");
      if (header)
        setTop(Math.max(0, Math.round(header.getBoundingClientRect().bottom)));
      if (window.innerWidth >= 768) setOpen(false); // the menu is for phones only
    };
    measure();
    const later = setTimeout(measure, 350); // the header may still be sliding when the menu opens
    window.addEventListener("resize", measure);

    const onKey = (event) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);

    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden"; // the page behind does not scroll

    return () => {
      clearTimeout(later);
      window.removeEventListener("resize", measure);
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [open]);

  return (
    <div className={`md:hidden ${open ? "" : "pointer-events-none"}`}>
      <div
        inert={!open}
        style={{ top }}
        className={`fixed inset-x-0 bottom-0 z-30 overflow-y-auto bg-page transition duration-300 ease-out ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="px-4 pb-8 pt-4">
          <div className="grid grid-cols-2 gap-3">
            <Link
              href={`/${lang}/cart`}
              onClick={(event) => {
                if (event.defaultPrevented || event.button !== 0) return;
                if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                event.preventDefault();
                setOpen(false);
                openCartDrawer();
              }}
              className="flex items-center justify-center gap-2 rounded-lg bg-brand px-3 py-2.5 text-center font-semibold text-white hover:bg-brand-alt"
            >
              <BagIcon className="h-5 w-5 shrink-0" />
              <span>{labels.cart}</span>
              {count > 0 && (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1 text-xs font-bold text-heading">
                  {new Intl.NumberFormat(lang === "bn" ? "bn-BD" : "en-US").format(count)}
                </span>
              )}
            </Link>
            <Link
              href={`/${lang}/track-order`}
              onClick={() => setOpen(false)}
              className="flex items-center justify-center gap-2 rounded-lg border-2 border-brand px-3 py-2.5 text-center font-semibold text-brand hover:bg-secondary"
            >
              <TruckIcon className="h-5 w-5 shrink-0" />
              <span>{labels.trackOrder}</span>
            </Link>
          </div>

          <nav className="mt-4 border-t border-subtle pt-2">
            <ul>
              {items.map((item) => (
                <MenuItem key={item.id} item={item} labels={labels} onNavigate={() => setOpen(false)} />
              ))}
            </ul>
          </nav>
        </div>
      </div>
    </div>
  );
}
