"use client";

import { useEffect } from "react";
import { reportSearchMiss } from "@/lib/search-miss";

// Placed on the results page when a search found nothing. Renders nothing.
export default function SearchMiss({ query, lang }) {
  useEffect(() => {
    reportSearchMiss(query, lang);
  }, [query, lang]);

  return null;
}
