"use client";

import { useCallback, useEffect, useRef, useState } from "react";

function Arrow({ dir }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={dir === "prev" ? "m15 18-6-6 6-6" : "m9 18 6-6-6-6"} />
    </svg>
  );
}

export default function ScrollRow({
  children,
  cards = false,
  className = "",
  prevLabel,
  nextLabel,
}) {
  const trackRef = useRef(null);
  const [edge, setEdge] = useState({ start: false, end: false });

  const update = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    setEdge({
      start: el.scrollLeft > 4,
      end: el.scrollLeft < max - 4,
    });
  }, []);

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    update();
    el.addEventListener("scroll", update, { passive: true });
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => {
      el.removeEventListener("scroll", update);
      ro.disconnect();
    };
  }, [update]);

  const page = (dir) => {
    const el = trackRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: "smooth" });
  };

  const scrollable = edge.start || edge.end;

  return (
    <div
      className={`scrollrow ${cards ? "scrollrow--cards" : ""} ${className}`}
    >
      <div ref={trackRef} className="scrollrow-track">
        {children}
      </div>

      {scrollable && (
        <>
          <button
            type="button"
            className="scrollrow-btn scrollrow-btn--prev"
            onClick={() => page(-1)}
            disabled={!edge.start}
            aria-label={prevLabel}
          >
            <Arrow dir="prev" />
          </button>
          <button
            type="button"
            className="scrollrow-btn scrollrow-btn--next"
            onClick={() => page(1)}
            disabled={!edge.end}
            aria-label={nextLabel}
          >
            <Arrow dir="next" />
          </button>
        </>
      )}
    </div>
  );
}
