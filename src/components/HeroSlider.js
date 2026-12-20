"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import Photo from "@/components/Photo";

// Banner slider (admin: Image Carousel). Swipe on phones, arrows on wide screens, dots, auto-advance
// every few seconds (paused while the mouse is over it, and off for visitors who asked for less motion).
// Each image shows in full, uncropped. With fullWidth the slider spans the whole screen, not just the content width.
//
// The banner size set in the Bagisto admin (Image Carousel) is 1920x700. The width and height below must match it:
// until a picture has downloaded, the browser reserves its space from these two numbers, and the slider is as high
// as its highest slide. Slides after the first one load lazily, so with wrong numbers the slider first stays taller
// than the loaded picture (an empty strip under the banner) and then shrinks when the other pictures arrive.
const BANNER_WIDTH = 1920;
const BANNER_HEIGHT = 700;

export default function HeroSlider({ slides, prevLabel, nextLabel, intervalMs = 5000, fullWidth = false }) {
  const trackRef = useRef(null);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = slides.length;

  const goTo = useCallback(
    (i) => {
      const el = trackRef.current;
      if (!el || count === 0) return;
      const next = (i + count) % count;
      el.scrollTo({ left: next * el.clientWidth, behavior: "smooth" });
      setIndex(next);
    },
    [count]
  );

  useEffect(() => {
    if (count < 2 || paused) return undefined;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
    const timer = setTimeout(() => goTo(index + 1), intervalMs);
    return () => clearTimeout(timer);
  }, [index, paused, count, goTo, intervalMs]);

  // Keeps the dots right when the visitor swipes.
  function onScroll() {
    const el = trackRef.current;
    if (!el || !el.clientWidth) return;
    const current = Math.round(el.scrollLeft / el.clientWidth);
    if (current !== index && current >= 0 && current < count) setIndex(current);
  }

  const arrow =
    "absolute top-1/2 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-heading shadow hover:bg-white md:flex";

  return (
    <section
      className={`relative overflow-hidden bg-secondary ${
        fullWidth ? "left-1/2 w-screen -translate-x-1/2" : "rounded-xl"
      }`}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <ul
        ref={trackRef}
        onScroll={onScroll}
        className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {slides.map((slide, i) => {
          const image = (
            <Photo
              src={slide.image}
              alt={slide.title || ""}
              width={BANNER_WIDTH}
              height={BANNER_HEIGHT}
              sizes="100vw"
              preload={i === 0}
              draggable={false}
              className="block h-auto w-full"
            />
          );
          return (
            <li key={`${slide.image}-${i}`} className="w-full shrink-0 snap-center">
              {slide.href ? <Link href={slide.href}>{image}</Link> : image}
            </li>
          );
        })}
      </ul>

      {count > 1 && (
        <>
          <button
            type="button"
            onClick={() => goTo(index - 1)}
            aria-label={prevLabel}
            className={`${arrow} left-3`}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M15 18l-6-6 6-6" />
            </svg>
          </button>
          <button
            type="button"
            onClick={() => goTo(index + 1)}
            aria-label={nextLabel}
            className={`${arrow} right-3`}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M9 18l6-6-6-6" />
            </svg>
          </button>

          <div className="absolute inset-x-0 bottom-3 flex justify-center gap-2">
            {slides.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => goTo(i)}
                aria-label={String(i + 1)}
                aria-current={i === index}
                className={`h-2 rounded-full transition-all ${
                  i === index ? "w-6 bg-white" : "w-2 bg-white/60"
                }`}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
