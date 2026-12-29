"use client";

import { addBuyNowItem } from "@/actions/cart";
import { trackAddToCart } from "@/lib/tracking-client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import AddToCartButton from "./AddToCartButton";
import { BoltIcon, CartIcon } from "./icons";
import WishlistHeart from "./WishlistHeart";
import Photo from "@/components/Photo";

// Quantity picker, "add to cart" and "buy now" (puts only this product in a separate cart, then opens the checkout).
// Also renders a sticky bottom bar (image, name, price, quantity picker, both buttons; on phones: row 1 = image, name, price on the right; row 2 = quantity picker and both buttons) that shows
// only while the main block above is out of the viewport.
export default function ProductActions({
  productId,
  lang,
  labels,
  disabled = false,
  soldOut = false,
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
  const barStep = "h-full px-2.5 text-lg leading-none text-heading disabled:opacity-40 md:px-3";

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

  // Quantity picker of the sticky bar (left of the two buttons).
  function barStepper(heightClass) {
    return (
      <div
        role="group"
        aria-label={labels.quantity}
        className={`flex ${heightClass} w-fit shrink-0 items-center rounded-lg border border-subtle`}
      >
        <button
          type="button"
          aria-label={labels.decrease}
          disabled={disabled || qty <= 1}
          onClick={() => setQty((q) => Math.max(1, q - 1))}
          className={barStep}
        >
          −
        </button>
        <span className="w-6 text-center font-semibold text-heading md:w-8">
          {qty}
        </span>
        <button
          type="button"
          aria-label={labels.increase}
          disabled={disabled || qty >= 99}
          onClick={() => setQty((q) => q + 1)}
          className={barStep}
        >
          +
        </button>
      </div>
    );
  }

  // Out of stock: one button that says so, plus the heart to save the product for later. No sticky bar.
  if (soldOut) {
    return (
      <div className="mt-6 flex max-w-md gap-3">
        <button
          type="button"
          disabled
          className="flex-1 cursor-not-allowed rounded-lg border border-subtle bg-secondary px-6 py-3 font-semibold text-red-700"
        >
          {labels.outOfStock}
        </button>
        <WishlistHeart
          productId={productId}
          lang={lang}
          label={labels.wishlist}
          variant="inline"
          track={track}
        />
      </div>
    );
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
        <div className="mx-auto max-w-[1440px] px-3 py-2 md:flex md:items-center md:justify-between md:gap-6 md:py-3">
          <div className="flex min-w-0 items-center gap-3 md:flex-1">
            {image && (
              <Photo
                src={image}
                alt={name}
                width={48}
                height={48}
                sizes="48px"
                className="h-10 w-10 shrink-0 rounded-md border border-subtle object-cover md:h-12 md:w-12"
              />
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-heading md:text-base">
                {name}
              </p>
              {/* Desktop: price under the name */}
              <p className="mt-0.5 hidden items-baseline gap-2 md:flex">
                <span className="text-base font-bold text-brand">
                  {priceText}
                </span>
                {oldPriceText && (
                  <span className="text-xs line-through">{oldPriceText}</span>
                )}
              </p>
            </div>
            {/* Phone: price on the right */}
            <div className="shrink-0 text-right md:hidden">
              <p className="text-base font-bold text-brand">{priceText}</p>
              {oldPriceText && (
                <p className="text-xs line-through">{oldPriceText}</p>
              )}
            </div>
          </div>

          <div className="mt-2 flex items-center gap-2 md:mt-0 md:shrink-0 md:gap-3">
            {barStepper("h-11")}

            <AddToCartButton
              productId={productId}
              quantity={qty}
              lang={lang}
              label={labels.addToCart}
              doneLabel={labels.added}
              errorLabel={labels.error}
              disabled={disabled}
              track={track}
              icon={<CartIcon className="h-4 w-4 shrink-0 md:h-5 md:w-5" />}
              className="inline-flex h-11 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-lg bg-brand-alt px-2 md:gap-2 whitespace-nowrap text-[13px] font-semibold text-white hover:opacity-90 disabled:opacity-40 md:flex-none md:px-6 md:text-sm"
            />
            <button
              type="button"
              disabled={disabled || pending}
              onClick={buyNow}
              className="inline-flex h-11 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-lg bg-brand px-2 md:gap-2 whitespace-nowrap text-[13px] font-semibold text-white hover:opacity-90 disabled:opacity-40 md:flex-none md:px-6 md:text-sm"
            >
              <BoltIcon className="h-4 w-4 shrink-0 md:h-5 md:w-5" />
              <span>{labels.buyNow}</span>
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
