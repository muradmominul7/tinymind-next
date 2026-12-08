"use client";

import { useEffect, useRef } from "react";
import { trackSearch } from "@/lib/tracking-client";

// Fires the Search event (Meta Pixel) / search (GA4) when the results page opens with a search word.
// Changing the page number, sort or filters keeps the same word, so it is not counted again.
// Renders nothing.
export default function SearchTrack({ query }) {
  const last = useRef(null);

  useEffect(() => {
    if (last.current === query) return;
    last.current = query;
    trackSearch(query);
  }, [query]);

  return null;
}
