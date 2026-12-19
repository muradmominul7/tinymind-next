"use client";

import { useState, useTransition } from "react";
import { addToCart } from "@/actions/cart";
import { announceCart } from "@/lib/cart-events";
import { trackAddToCart } from "@/lib/tracking-client";

export default function AddToCartButton({
  productId,
  quantity = 1,
  lang,
  label,
  doneLabel,
  errorLabel,
  className,
  icon,
  disabled = false,
  track,
}) {
  const [pending, start] = useTransition();
  const [state, setState] = useState("idle");

  function onClick() {
    start(async () => {
      // If the call to the server itself fails (connection lost, server restarting), show the small error
      // text on the button instead of letting the whole page break.
      let result;
      try {
        result = await addToCart({ productId, quantity, lang });
      } catch {
        result = { ok: false };
      }
      if (result.ok) {
        announceCart(result.count);
        if (track) trackAddToCart([{ ...track, quantity }]);
      }
      setState(result.ok ? "done" : "error");
      setTimeout(() => setState("idle"), 2000);
    });
  }

  const text = state === "done" ? doneLabel : state === "error" ? errorLabel : label;

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || pending}
      aria-live="polite"
      className={className}
    >
      {icon ? (
        <>
          {icon}
          <span>{text}</span>
        </>
      ) : (
        text
      )}
    </button>
  );
}
