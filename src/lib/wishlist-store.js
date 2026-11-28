"use client";

import { useSyncExternalStore } from "react";

// One small shared store for the whole page: the product ids on the wishlist, so that every heart on a page
// (and the one on the product page) agrees, and Bagisto is asked once, not once per heart.
const EMPTY = { ids: null, signedIn: false, loading: false, loadedAt: 0, flag: null };
let state = EMPTY;
const listeners = new Set();

const emit = () => listeners.forEach((listener) => listener());
const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const useWishlist = () => useSyncExternalStore(subscribe, () => state, () => EMPTY);

export function setWishlistIds(ids) {
  state = { ...state, ids, signedIn: true, loadedAt: Date.now() };
  emit();
}

async function load() {
  if (state.loading) return;
  state = { ...state, loading: true };
  emit();

  try {
    const res = await fetch("/api/wishlist", { cache: "no-store" });
    const data = await res.json();
    state = {
      ...state,
      ids: Array.isArray(data.ids) ? data.ids.map(Number) : [],
      signedIn: Boolean(data.signedIn),
      loading: false,
      loadedAt: Date.now(),
    };
  } catch {
    state = { ...state, ids: [], loading: false, loadedAt: Date.now() };
  }

  emit();
}

// Called by every heart when it appears or the page changes. Whether someone is signed in comes from the plain
// "customer_session" cookie. A sign in, a sign out or a list older than half a minute makes it ask again.
export function syncWishlist() {
  const flag = /(?:^|; )customer_session=1/.test(document.cookie);

  if (flag !== state.flag) {
    state = flag ? { ...EMPTY, flag } : { ...EMPTY, ids: [], flag };
    emit();
  }

  if (flag && !state.loading && (state.ids === null || Date.now() - state.loadedAt > 30000)) load();
}
