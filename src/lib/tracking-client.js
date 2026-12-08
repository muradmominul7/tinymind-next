"use client";

// Browser events of the storefront for Meta Pixel (fbq) and GA4 (gtag), fired next to each other.
// The base codes are in components/SiteTracking.js. If they are not there (no ids, or an ad blocker),
// every function here quietly does nothing.
//
// Purchase is NOT sent from the browser. A cash on delivery order is only a real sale after the phone
// confirmation, so tinymind-headless sends Purchase (Conversions API + GA4) when the order is confirmed.
//
// Item: { sku, name, price, quantity }. The sku is the content id, the same one the Meta catalog and the
// server side Purchase use.

const CURRENCY = "BDT";

function newEventId() {
  try {
    return crypto.randomUUID();
  } catch {
    return `e_${Date.now()}_${Math.random().toString(36).slice(2)}`;
  }
}

function clean(items) {
  return (Array.isArray(items) ? items : [])
    .filter((i) => i && i.sku)
    .map((i) => ({
      sku: String(i.sku),
      name: String(i.name ?? ""),
      price: Number(i.price) || 0,
      quantity: Math.max(1, Number(i.quantity) || 1),
    }));
}

function meta(event, list) {
  if (typeof window === "undefined" || typeof window.fbq !== "function") return;

  window.fbq(
    "track",
    event,
    {
      content_ids: list.map((i) => i.sku),
      content_type: "product",
      contents: list.map((i) => ({ id: i.sku, quantity: i.quantity, item_price: i.price })),
      content_name: list.map((i) => i.name).join(", "),
      num_items: list.reduce((n, i) => n + i.quantity, 0),
      value: list.reduce((sum, i) => sum + i.price * i.quantity, 0),
      currency: CURRENCY,
    },
    { eventID: newEventId() }
  );
}

function ga4(event, list) {
  if (typeof window === "undefined" || typeof window.gtag !== "function") return;

  window.gtag("event", event, {
    currency: CURRENCY,
    value: list.reduce((sum, i) => sum + i.price * i.quantity, 0),
    items: list.map((i) => ({
      item_id: i.sku,
      item_name: i.name,
      price: i.price,
      quantity: i.quantity,
    })),
  });
}

function fire(metaEvent, gaEvent, items) {
  const list = clean(items);
  if (!list.length) return;

  meta(metaEvent, list);
  ga4(gaEvent, list);
}

// A product page was opened.
export const trackViewContent = (items) => fire("ViewContent", "view_item", items);

// A product went into the cart (add to cart button or buy now).
export const trackAddToCart = (items) => fire("AddToCart", "add_to_cart", items);

// The customer started filling the checkout form.
export const trackInitiateCheckout = (items) => fire("InitiateCheckout", "begin_checkout", items);

// A product went on the wishlist (heart button).
export const trackAddToWishlist = (items) => fire("AddToWishlist", "add_to_wishlist", items);

// The visitor searched for something (the search results page opened with a search word).
export function trackSearch(query) {
  const text = String(query ?? "").trim().slice(0, 100);
  if (!text || typeof window === "undefined") return;

  if (typeof window.fbq === "function") {
    window.fbq("track", "Search", { search_string: text, currency: CURRENCY }, { eventID: newEventId() });
  }

  if (typeof window.gtag === "function") window.gtag("event", "search", { search_term: text });
}

// Every page the visitor opens, also the ones reached without a reload (see components/RouteTracker.js).
export function trackPageView() {
  if (typeof window === "undefined") return;

  if (typeof window.fbq === "function") window.fbq("track", "PageView");

  if (typeof window.gtag === "function") {
    window.gtag("event", "page_view", {
      page_location: window.location.href,
      page_path: window.location.pathname,
      page_title: document.title,
    });
  }
}
