"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { trackPageView } from "@/lib/tracking-client";

// Sends a page view to Meta Pixel and GA4 for the first page and for every page opened afterwards without
// a reload (Next.js changes pages in the browser, so the base codes alone would count only the first one).
// The short wait lets the new page set its title before GA4 reads it.
export default function RouteTracker() {
  const pathname = usePathname();
  const last = useRef(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (last.current === pathname) return;
      last.current = pathname;
      trackPageView();
    }, 150);

    return () => clearTimeout(timer);
  }, [pathname]);

  return null;
}
