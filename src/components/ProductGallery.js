"use client";

import { useRef, useState } from "react";
import Photo from "@/components/Photo";

const ZOOM = 2; // how much the picture grows while the mouse is over it

// Main images sit side by side in a snap slider: a finger drags them along and they
// settle smoothly on the next picture. Up/down still scrolls the page.
// Thumbnails are shown on wide screens only (phones use swiping).
// With a mouse, the picture under the pointer zooms smoothly toward it.
export default function ProductGallery({ images, name }) {
  const [active, setActive] = useState(0);
  const [zoom, setZoom] = useState({ on: false, x: 50, y: 50 });
  const trackRef = useRef(null);
  const frame = useRef(0);

  if (!images.length) return null;

  const count = images.length;

  // Work out which picture is in view while the slider moves.
  function onScroll() {
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      const el = trackRef.current;
      if (!el || !el.clientWidth) return;
      const index = Math.round(el.scrollLeft / el.clientWidth);
      setActive(Math.min(count - 1, Math.max(0, index)));
    });
  }

  function goTo(index) {
    const el = trackRef.current;
    if (!el) return;
    el.scrollTo({ left: index * el.clientWidth, behavior: "smooth" });
  }

  function onMove(event) {
    if (event.pointerType !== "mouse") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const box = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - box.left) / box.width) * 100;
    const y = ((event.clientY - box.top) / box.height) * 100;
    setZoom({
      on: true,
      x: Math.min(100, Math.max(0, x)),
      y: Math.min(100, Math.max(0, y)),
    });
  }

  const onLeave = () => setZoom((z) => ({ ...z, on: false }));

  return (
    <div className="flex flex-col-reverse gap-3 lg:flex-row">
      {count > 1 && (
        <ul className="hidden gap-2 lg:flex lg:flex-col lg:overflow-y-auto">
          {images.map((src, i) => (
            <li key={src} className="shrink-0">
              <button
                type="button"
                onClick={() => goTo(i)}
                aria-label={`${name} ${i + 1}`}
                aria-current={i === active}
                className={`block overflow-hidden rounded-lg border-2 ${
                  i === active ? "border-brand" : "border-subtle"
                }`}
              >
                <Photo src={src} alt="" width={80} height={80} sizes="80px" className="h-20 w-20 object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="relative min-w-0 flex-1 overflow-hidden rounded-xl border border-subtle bg-page">
        <div
          ref={trackRef}
          onScroll={onScroll}
          className="flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {images.map((src, i) => (
            <div
              key={src}
              onPointerMove={onMove}
              onPointerLeave={onLeave}
              className={`w-full shrink-0 snap-center snap-always overflow-hidden ${
                zoom.on && i === active ? "cursor-zoom-in" : ""
              }`}
            >
              <Photo
                src={src}
                alt={i === 0 ? name : `${name} ${i + 1}`}
                width={800}
                height={800}
                sizes="(min-width: 1024px) 1100px, 100vw"
                preload={i === 0}
                draggable={false}
                className="block w-full select-none"
                style={{
                  transform: `scale(${zoom.on && i === active ? ZOOM : 1})`,
                  transformOrigin: `${zoom.x}% ${zoom.y}%`,
                  transition:
                    "transform 0.5s cubic-bezier(0.22, 1, 0.36, 1), transform-origin 0.15s ease-out",
                  willChange: "transform",
                }}
              />
            </div>
          ))}
        </div>

        {count > 1 && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-2 right-2 rounded-full bg-black/55 px-2.5 py-0.5 text-xs font-semibold text-white lg:hidden"
          >
            {active + 1} / {count}
          </span>
        )}
      </div>
    </div>
  );
}
