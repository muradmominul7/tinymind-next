"use client";

import { addBuyNowItem } from "@/actions/cart";
import { trackAddToCart } from "@/lib/tracking-client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import AddToCartButton from "./AddToCartButton";
import WishlistHeart from "./WishlistHeart";
import Photo from "@/components/Photo";

// Quantity picker, "add to cart" and "buy now" (puts only this product in a separate cart, then opens the checkout).
// Also renders a sticky bottom bar (image, name, price, both buttons) that shows
// only while the main block above is out of the viewport.
export default function ProductActions({
  productId,
  lang,
  labels,
  disabled = false,
  name,
  image,
  priceText,
  oldPriceText,
  track,
}) {
  const router = useRouter();
  const [qty, setQty] = useState(1);
  const [failed, setFailed] = useState(false);
  const [pending, start] = useTransition();
  const [stickyVisible, setStickyVisible] = useState(false);
  const mainRef = useRef(null);
  const barRef = useRef(null);
  const step = "px-3 py-3 text-lg leading-none text-brand disabled:opacity-40";

  // Show the sticky bar when the main buttons are not on screen.
  useEffect(() => {
    const el = mainRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) => setStickyVisible(!entry.isIntersecting),
      { threshold: 0 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Lets the floating widgets (contact, social proof) sit just above the bar, and adds the same space at the
  // bottom of the page (see globals.css) so the footer is not hidden behind the bar.
  // The variable exists only while the bar is visible; it follows the bar's height if the screen is resized.
  useEffect(() => {
    const root = document.documentElement;
    const bar = barRef.current;
    if (!stickyVisible || !bar) {
      root.style.removeProperty("--sticky-bar-h");
      return;
    }

    const apply = () =>
      root.style.setProperty("--sticky-bar-h", `${bar.offsetHeight}px`);
    apply();

    let observer;
    if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(apply);
      observer.observe(bar);
    }

    return () => {
      if (observer) observer.disconnect();
      root.style.removeProperty("--sticky-bar-h");
    };
  }, [stickyVisible]);

  function buyNow() {
    start(async () => {
      // If the call to the server itself fails, show the small error text instead of breaking the page.
      let result;
      try {
        result = await addBuyNowItem({ productId, quantity: qty, lang });
      } catch {
        result = { ok: false };
      }
      if (result.ok) {
        if (track) trackAddToCart([{ ...track, quantity: qty }]);
        router.push(`/${lang}/checkout?mode=buy-now`);
      } else {
        setFailed(true);
      }
    });
  }

  return (
    <>
      <div ref={mainRef} className="mt-6 flex max-w-md flex-col gap-3">
        <div className="flex gap-3">
          <div
            role="group"
            aria-label={labels.quantity}
            className="flex items-center rounded-lg border border-brand"
          >
            <button
              type="button"
              aria-label={labels.decrease}
              disabled={disabled || qty <= 1}
              onClick={() => setQty((q) => Math.max(1, q - 1))}
              className={step}
            >
              −
            </button>
            <span className="w-10 text-center font-semibold text-heading">
              {qty}
            </span>
            <button
              type="button"
              aria-label={labels.increase}
              disabled={disabled || qty >= 99}
              onClick={() => setQty((q) => q + 1)}
              className={step}
            >
              +
            </button>
          </div>

          <AddToCartButton
            productId={productId}
            quantity={qty}
            lang={lang}
            label={labels.addToCart}
            doneLabel={labels.added}
            errorLabel={labels.error}
            disabled={disabled}
            track={track}
            className="flex-1 rounded-lg border border-brand px-6 py-3 font-semibold text-brand hover:bg-secondary disabled:opacity-40"
          />

          <WishlistHeart
            productId={productId}
            lang={lang}
            label={labels.wishlist}
            variant="inline"
            track={track}
          />
        </div>

        <button
          type="button"
          disabled={disabled || pending}
          onClick={buyNow}
          className="rounded-lg bg-brand px-6 py-3 font-semibold text-white hover:bg-brand-alt disabled:opacity-40"
        >
          {labels.buyNow}
        </button>

        {failed && (
          <p role="alert" className="text-sm font-semibold text-red-600">
            {labels.error}
          </p>
        )}
      </div>

      {/* Sticky bar */}
      <div
        ref={barRef}
        aria-hidden={!stickyVisible}
        inert={!stickyVisible}
        className={`fixed inset-x-0 bottom-0 z-30 border-t border-subtle bg-white shadow-[0_-4px_16px_rgba(0,0,0,0.08)] transition-transform duration-700 motion-reduce:transition-none ${
          stickyVisible ? "translate-y-0" : "translate-y-full"
        }`}
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <div className="mx-auto max-w-[1440px] px-3 py-2 md:flex md:items-center md:gap-6 md:py-3">
          <div className="flex items-center gap-3 md:min-w-0 md:flex-1">
            {image && (
              <Photo
                src={image}
                alt={name}
                width={40}
                height={40}
                sizes="40px"
                className="h-10 w-10 shrink-0 rounded-md border border-subtle object-cover"
              />
            )}
            <p className="min-w-0 flex-1 truncate text-sm font-semibold text-heading">
              {name}
            </p>
            <div className="flex shrink-0 items-baseline gap-2">
              {oldPriceText && (
                <span className="text-xs line-through">{oldPriceText}</span>
              )}
              <span className="text-base font-bold text-heading">
                {priceText}
              </span>
            </div>
          </div>

          <div className="mt-2 grid grid-cols-2 gap-2 md:mt-0 md:w-[300px] md:shrink-0 lg:w-[440px]">
            <AddToCartButton
              productId={productId}
              quantity={qty}
              lang={lang}
              label={labels.addToCart}
              doneLabel={labels.added}
              errorLabel={labels.error}
              disabled={disabled}
              track={track}
              className="h-11 rounded-lg border-2 border-brand text-sm font-semibold text-brand hover:bg-secondary disabled:opacity-40"
            />
            <button
              type="button"
              disabled={disabled || pending}
              onClick={buyNow}
              className="h-11 rounded-lg bg-brand text-sm font-semibold text-white hover:bg-brand-alt disabled:opacity-40"
            >
              {labels.buyNow}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
