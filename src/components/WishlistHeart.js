"use client";

import { toggleWishlistAction } from "@/actions/wishlist";
import { trackAddToWishlist } from "@/lib/tracking-client";
import { setWishlistIds, syncWishlist, useWishlist } from "@/lib/wishlist-store";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useTransition } from "react";

// The heart that puts a product on the wishlist or takes it off.
// variant "card": the small round heart in the corner of a product card.
// variant "inline": a square button next to "Add to cart" on the product page.
// Nobody signed in: it leads to the sign in page.
// track (optional): { sku, name, price } of the product, for the Meta Pixel / GA4 "add to wishlist" event.
export default function WishlistHeart({ productId, lang, label, variant = "card", track }) {
  const router = useRouter();
  const pathname = usePathname();
  const { ids } = useWishlist();
  const [pending, start] = useTransition();
  const id = Number(productId);
  const active = Array.isArray(ids) && ids.includes(id);

  useEffect(() => {
    syncWishlist();
  }, [pathname]);

  function onClick(event) {
    event.preventDefault();
    event.stopPropagation();

    if (!/(?:^|; )customer_session=1/.test(document.cookie)) {
      router.push(`/${lang}/login`);
      return;
    }

    const before = ids ?? [];
    setWishlistIds(active ? before.filter((value) => value !== id) : [...before, id]);

    start(async () => {
      const result = await toggleWishlistAction(lang, id);

      if (result.ok) {
        // Only putting a product on the list counts, taking it off does not.
        if (!active && result.wishlisted !== false && track) trackAddToWishlist([{ ...track, quantity: 1 }]);

        const others = before.filter((value) => value !== id);
        setWishlistIds(Array.isArray(result.ids) ? result.ids : result.wishlisted ? [...others, id] : others);
        // On the wishlist page the card of a removed product goes away.
        if (/\/wishlist\/?$/.test(window.location.pathname)) router.refresh();
      } else {
        setWishlistIds(before);
        if (result.reason === "signin") router.push(`/${lang}/login`);
      }
    });
  }

  const className =
    variant === "inline"
      ? "flex shrink-0 items-center justify-center rounded-lg border border-brand px-4 text-brand hover:bg-secondary disabled:opacity-60"
      : "absolute right-2 top-2 rounded-full bg-white/90 p-1.5 text-heading hover:text-brand-alt disabled:opacity-60";

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={pending}
      aria-label={label}
      aria-pressed={active}
      title={label}
      className={`${className} ${active ? "text-red-500" : ""}`}
    >
      <svg
        className={variant === "inline" ? "h-6 w-6" : "h-5 w-5"}
        viewBox="0 0 24 24"
        fill={active ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
      </svg>
    </button>
  );
}
