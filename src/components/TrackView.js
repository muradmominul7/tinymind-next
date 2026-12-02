"use client";

import { useEffect, useRef } from "react";
import { trackViewContent } from "@/lib/tracking-client";

// Fires ViewContent / view_item once when a product page opens. Renders nothing.
export default function TrackView({ item }) {
  const done = useRef(false);

  useEffect(() => {
    if (done.current) return;
    done.current = true;
    trackViewContent([item]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return null;
}
