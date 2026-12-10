"use client";

import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { applyCoupon, removeCoupon } from "@/actions/coupon";

// The coupon box (cart page, checkout page and cart drawer). All texts come from the dictionary (cart.coupon).
// `applied` is the coupon code the cart holds now (or null).
// `onChanged` runs after a coupon was applied or removed; without it the page is refreshed (cart and checkout
// pages). The cart drawer passes its own reload.
// It is not a <form>, because the checkout page puts it inside the order form.
export default function CouponBox({ lang, applied, labels, onChanged, buyNow = false, className = "mb-4 border-b border-subtle pb-4" }) {
  const router = useRouter();
  const inputId = `coupon-${useId()}`; // the box can be on the page twice (cart page and cart drawer)
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  const done = () => (onChanged ? onChanged() : router.refresh());

  function onApply() {
    if (pending) return;

    const value = code.trim();
    if (!value) {
      setError(labels.empty);
      return;
    }

    setError("");
    startTransition(async () => {
      const result = await applyCoupon({ lang, code: value, buyNow });

      if (result.ok) {
        setCode("");
        done();
      } else {
        setError(result.status === "invalid" ? labels.invalid : labels.failed);
      }
    });
  }

  function onRemove() {
    if (pending) return;

    setError("");
    startTransition(async () => {
      const result = await removeCoupon({ lang, buyNow });

      if (result.ok) done();
      else setError(labels.failed);
    });
  }

  return (
    <div className={className}>
      {applied ? (
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm">
            {labels.applied} <span className="font-semibold text-heading">{applied}</span>
          </p>
          <button
            type="button"
            onClick={onRemove}
            disabled={pending}
            className="shrink-0 text-sm font-semibold text-brand underline disabled:opacity-60"
          >
            {pending ? labels.removing : labels.remove}
          </button>
        </div>
      ) : (
        <div>
          <label htmlFor={inputId} className="mb-2 block text-sm font-semibold text-heading">
            {labels.title}
          </label>
          <div className="flex gap-2">
            <input
              id={inputId}
              name="coupon"
              type="text"
              value={code}
              onChange={(event) => {
                setCode(event.target.value);
                setError("");
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  onApply();
                }
              }}
              placeholder={labels.placeholder}
              autoComplete="off"
              autoCapitalize="characters"
              maxLength={50}
              aria-invalid={Boolean(error)}
              className="min-w-0 flex-1 rounded-lg border border-subtle bg-white px-3 py-2.5 text-base text-heading outline-none focus:border-brand-alt"
            />
            <button
              type="button"
              onClick={onApply}
              disabled={pending}
              className="shrink-0 rounded-lg bg-brand px-4 py-2.5 font-semibold text-white hover:bg-brand-alt disabled:opacity-60"
            >
              {pending ? labels.applying : labels.apply}
            </button>
          </div>
        </div>
      )}

      <p role="status" aria-live="polite" className={error ? "mt-2 text-sm text-red-600" : "sr-only"}>
        {error}
      </p>
    </div>
  );
}
