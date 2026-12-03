"use client";

import ErrorView from "@/components/ErrorView";
import { useRouter } from "next/navigation";
import { startTransition, useEffect } from "react";

// A page of a language failed (for example the backend is down). Header and footer stay; only the page is replaced.
export default function ErrorPage({ error, reset }) {
  const router = useRouter();

  useEffect(() => {
    console.error("Page error", error);
  }, [error]);

  // The failure happened on the server, so the page data must be fetched again, not only re-rendered.
  function retry() {
    startTransition(() => {
      router.refresh();
      reset();
    });
  }

  return <ErrorView kind="error" onRetry={retry} />;
}
