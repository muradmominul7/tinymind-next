"use client";

import { errorTexts, langFromPath } from "@/lib/error-texts";
import { usePathname } from "next/navigation";

// Shown while a list page (shop, category, search) is loading: a grid of pulsing cards.
export default function PageLoading() {
  const t = errorTexts(langFromPath(usePathname()));

  return (
    <div role="status" aria-live="polite" aria-busy="true">
      <span className="sr-only">{t.loading.label}</span>
      <div className="mb-6 h-8 w-48 animate-pulse rounded-lg bg-secondary" />
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="aspect-square animate-pulse rounded-2xl bg-secondary" />
        ))}
      </div>
    </div>
  );
}
