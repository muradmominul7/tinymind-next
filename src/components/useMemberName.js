"use client";

import { useEffect, useState } from "react";

// Who is looking at the page? Asked once from /api/auth/me (the token stays in its httpOnly cookie).
// undefined = not known yet, null = not signed in, "name" = signed-in customer.
export function useMemberName() {
  const [name, setName] = useState(undefined);

  useEffect(() => {
    let alive = true;

    fetch("/api/auth/me", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : { name: null }))
      .then((data) => {
        if (alive) setName(data?.name || null);
      })
      .catch(() => {
        if (alive) setName(null);
      });

    return () => {
      alive = false;
    };
  }, []);

  return name;
}
