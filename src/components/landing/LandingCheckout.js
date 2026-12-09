"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { captureLandingLead, placeLandingOrder } from "@/actions/landing";
import { emailProblem, orderEmail } from "@/lib/checkout";

// The order form of a landing page: product choice, totals, phone check, lead capture and the
// Meta Pixel / GA4 funnel events. It is the old Blade form and script (show.blade.php) written for React.
// All texts come from the backend in the language chosen on the landing page (page.texts).

const PHONE = /^(?:\+?88)?01[3-9]\d{8}$/;
const INITIATE_CHECKOUT_MIN_DIGITS = 5;

// emailProblem() (src/lib/checkout.js) gives these keys; the texts for them come from the landing page texts.
const EMAIL_ERROR_TEXT = { emailRequired: "email-required", emailInvalid: "email-invalid" };

const toEnglishDigits = (str) => str.replace(/[০-৯]/g, (d) => "০১২৩৪৫৬৭৮৯".indexOf(d));
const formatTaka = (n) => "৳" + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const formatShort = (n) => "৳ " + n.toLocaleString("en-US", { maximumFractionDigits: 2 });

function cookie(name) {
  const match = document.cookie.match(new RegExp("(^|; )" + name + "=([^;]*)"));
  return match ? decodeURIComponent(match[2]) : "";
}

function gaClientId() {
  const parts = cookie("_ga").split(".");
  return parts.length >= 4 ? parts[2] + "." + parts[3] : "";
}

function ensureDeviceHash() {
  const saved = cookie("device_hash");
  if (saved) return saved;

  const raw = [
    navigator.userAgent || "",
    navigator.language || "",
    screen.width + "x" + screen.height,
    new Date().getTimezoneOffset(),
  ].join("|");
  let hash = 0;
  for (let i = 0; i < raw.length; i += 1) {
    hash = (hash << 5) - hash + raw.charCodeAt(i);
    hash |= 0;
  }
  const value = "fp_" + Math.abs(hash);
  document.cookie = "device_hash=" + encodeURIComponent(value) + ";path=/;max-age=31536000";

  return value;
}

function leadSessionKey() {
  const saved = cookie("lead_session");
  if (saved) return saved;

  const key = "sess_" + Date.now() + "_" + Math.random().toString(36).slice(2);
  document.cookie = "lead_session=" + encodeURIComponent(key) + ";path=/;max-age=604800";

  return key;
}

export default function LandingCheckout({ page }) {
  const router = useRouter();
  const t = page.texts;
  const items = page.items;
  const multi = page.is_multiple;
  const { cheap_districts: cheapDistricts, cheap_price: cheapPrice, default_price: defaultPrice } = page.shipping;

  const itemsById = useMemo(() => Object.fromEntries(items.map((i) => [i.id, i])), [items]);

  // One product only: no picker. No product with more than 1 in stock: no quantity buttons.
  const showPicker = items.length > 1;
  const showQty = items.some((i) => i.max > 1);

  const [selected, setSelected] = useState(() => {
    const sel = {};
    Object.keys(page.initial_selection ?? {}).forEach((id) => {
      const it = itemsById[id];
      if (it && it.max > 0 && (multi || Object.keys(sel).length === 0)) sel[id] = true;
    });
    return sel;
  });
  const [qtys, setQtys] = useState(() => {
    const q = {};
    items.forEach((i) => (q[i.id] = 1));
    Object.entries(page.initial_selection ?? {}).forEach(([id, qty]) => {
      const it = itemsById[id];
      if (it && it.max > 0) q[id] = Math.min(Math.max(parseInt(qty, 10) || 1, 1), it.max);
    });
    return q;
  });
  const [form, setForm] = useState({ name: "", phone: "", district: "", address: "" });
  const [phoneBad, setPhoneBad] = useState(false);
  // A copy of the order by e-mail is optional: the box is off, and the e-mail field opens only when it is ticked.
  const [wantsEmail, setWantsEmail] = useState(false);
  const [email, setEmail] = useState("");
  const [emailTouched, setEmailTouched] = useState(false);
  const [itemsError, setItemsError] = useState(false);
  const [errors, setErrors] = useState([]);
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const sectionRef = useRef(null);
  const errorBoxRef = useRef(null);
  const itemsErrorRef = useRef(null);
  const phoneRef = useRef(null);
  const emailRef = useRef(null);
  const captureTimer = useRef(null);
  const tracked = useRef({ viewContent: false, addToCart: false, initiateCheckout: false });

  const list = Object.keys(selected).map((id) => ({ ...itemsById[id], qty: qtys[id] }));
  const subtotal = list.reduce((sum, i) => sum + i.price * i.qty, 0);
  const totalQty = list.reduce((sum, i) => sum + i.qty, 0);
  const emailIssue = wantsEmail ? emailProblem(email, emailTouched) : null;
  const shipping = form.district && cheapDistricts.includes(form.district) ? cheapPrice : defaultPrice;

  // The delayed lead capture and the events read the newest values through this.
  const latest = useRef({});
  latest.current = { list, subtotal, totalQty, form };

  // ---- Meta Pixel + GA4 funnel events ----
  function buildPixel() {
    const { list: l, subtotal: s, totalQty: q } = latest.current;
    return {
      content_ids: l.map((i) => i.sku),
      content_type: "product",
      contents: l.map((i) => ({ id: i.sku, quantity: i.qty, item_price: i.price })),
      content_name: l.map((i) => i.name).join(", "),
      num_items: q,
      value: s,
      currency: "BDT",
    };
  }

  function buildGa4() {
    const { list: l, subtotal: s } = latest.current;
    return {
      currency: "BDT",
      value: s,
      items: l.map((i) => ({ item_id: i.sku, item_name: i.name, price: i.price, quantity: i.qty })),
    };
  }

  function fire(fbEvent, gaEvent) {
    if (typeof window.fbq === "function") window.fbq("track", fbEvent, buildPixel());
    if (typeof window.gtag === "function") window.gtag("event", gaEvent, buildGa4());
  }

  function trackAddToCart() {
    if (tracked.current.addToCart) return;
    tracked.current.addToCart = true;
    fire("AddToCart", "add_to_cart");
  }

  function trackInitiateCheckout(phoneValue) {
    if (tracked.current.initiateCheckout) return;
    if (phoneValue.replace(/\D/g, "").length < INITIATE_CHECKOUT_MIN_DIGITS) return;

    trackAddToCart(); // autofill without a focus must not skip add_to_cart
    tracked.current.initiateCheckout = true;
    fire("InitiateCheckout", "begin_checkout");
  }

  useEffect(() => {
    // 1. ViewContent / view_item on page load (once, also under React strict mode)
    if (tracked.current.viewContent) return;
    tracked.current.viewContent = true;
    fire("ViewContent", "view_item");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ---- Floating order button on phones: shown while the checkout section is on screen ----
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return undefined;

    if (!("IntersectionObserver" in window)) {
      document.body.classList.add("lp-float-on");
      return () => document.body.classList.remove("lp-float-on");
    }

    const observer = new IntersectionObserver(
      (entries) => document.body.classList.toggle("lp-float-on", entries[0].isIntersecting),
      { rootMargin: "0px 0px -30% 0px" }
    );
    observer.observe(section);

    return () => {
      observer.disconnect();
      document.body.classList.remove("lp-float-on");
    };
  }, []);

  useEffect(() => () => clearTimeout(captureTimer.current), []);

  // ---- Lead capture: saves the half-filled form shortly after the customer stops typing ----
  function scheduleCapture() {
    clearTimeout(captureTimer.current);
    captureTimer.current = setTimeout(() => {
      const { list: l, subtotal: s, form: f } = latest.current;
      const districtName = page.districts.find((d) => d.code === f.district)?.name ?? "";

      captureLandingLead(page.slug, {
        session_key: leadSessionKey(),
        phone: f.phone.trim(),
        first_name: f.name.trim(),
        address: f.address.trim(),
        district: districtName,
        cart_items: l.map((i) => ({ name: i.name, qty: i.qty, price: i.price })),
        cart_total: s,
        fbp: cookie("_fbp"),
        fbc: cookie("_fbc"),
        ga_client_id: gaClientId(),
      }).catch(() => {});
    }, 2200);
  }

  // ---- Product choice ----
  function selectItem(id) {
    setSelected((prev) => (multi ? { ...prev, [id]: true } : { [id]: true }));
  }

  function toggleItem(id) {
    const it = itemsById[id];
    if (!it || it.max < 1) return;

    setSelected((prev) => {
      if (multi && prev[id]) {
        const next = { ...prev };
        delete next[id];
        return next;
      }
      return multi ? { ...prev, [id]: true } : { [id]: true };
    });
    setItemsError(false);
    scheduleCapture();
  }

  function changeQty(id, delta, alsoSelect) {
    const it = itemsById[id];
    const next = (qtys[id] ?? 1) + delta;
    if (!it || next < 1 || next > it.max) return;

    setQtys((prev) => ({ ...prev, [id]: next }));
    if (alsoSelect) {
      selectItem(id);
      setItemsError(false);
    }
    scheduleCapture();
  }

  // ---- Fields ----
  function onPhone(e) {
    const value = toEnglishDigits(e.target.value);
    setForm((f) => ({ ...f, phone: value }));
    setPhoneBad(value.trim() !== "" && !PHONE.test(value.trim()));
    trackInitiateCheckout(value);
    scheduleCapture();
  }

  function onField(key) {
    return (e) => {
      const value = e.target.value;
      setForm((f) => ({ ...f, [key]: value }));
      scheduleCapture();
    };
  }

  // ---- Submit ----
  async function onSubmit(e) {
    e.preventDefault();
    if (submitting) return;

    if (list.length === 0) {
      setItemsError(true);
      itemsErrorRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    if (!PHONE.test(form.phone.trim())) {
      setPhoneBad(true);
      phoneRef.current?.focus();
      return;
    }

    // The e-mail is checked only when the customer ticked the box to give one.
    if (wantsEmail && emailProblem(email, true)) {
      setEmailTouched(true);
      emailRef.current?.focus();
      return;
    }

    setErrors([]);
    setServerError("");
    setSubmitting(true);

    let result;
    try {
      result = await placeLandingOrder(page.slug, {
        customer_name: form.name.trim(),
        customer_phone: form.phone.trim(),
        customer_address: form.address.trim(),
        // The customer's own address, or <phone>@nomail.com when the box is not ticked (same as the main checkout).
        customer_email: orderEmail(form.phone, wantsEmail ? email : ""),
        district: form.district || "BD01", // as the old page: no district chosen means BD01
        items: Object.fromEntries(list.map((i) => [i.id, i.qty])),
        website: e.currentTarget.elements.website?.value ?? "",
        og_device_hash: ensureDeviceHash(),
      });
    } catch (error) {
      result = { ok: false, failed: true, errors: [] };
    }

    if (result.ok) {
      if (result.redirect) {
        router.push(result.redirect); // stays "submitting" until the thank-you page opens
      } else {
        setSubmitting(false);
      }
      return;
    }

    setSubmitting(false);
    if (result.blocked) {
      setServerError(result.message);
    } else if (result.errors?.length) {
      setErrors(result.errors);
    } else {
      setServerError(t["error-failed"]);
    }
    setTimeout(() => errorBoxRef.current?.scrollIntoView({ behavior: "smooth", block: "center" }), 50);
  }

  const heading = { color: "var(--color-heading, #05345C)" };
  const brand = { color: "var(--color-brand, #07335A)" };

  return (
    <section id="checkout-form" ref={sectionRef} className="lp-checkout px-5 py-8 md:px-8 md:py-20">
      <div className="mx-auto max-w-[1280px]">
        <h2 className="mb-4 text-center text-lg font-bold md:mb-8 md:text-2xl" style={brand}>
          {t.heading}
        </h2>

        <div ref={errorBoxRef}>
          {errors.length > 0 && (
            <div className="mb-4 rounded bg-red-100 p-3 text-sm text-red-800">
              <ul className="list-inside list-disc">
                {errors.map((message) => (
                  <li key={message}>{message}</li>
                ))}
              </ul>
            </div>
          )}

          {serverError && (
            <div className="mb-4 rounded-lg border-2 border-red-400 bg-red-100 p-5 text-center text-base font-semibold text-red-800">
              {serverError}
            </div>
          )}
        </div>

        <form onSubmit={onSubmit} className="grid grid-cols-1 items-start gap-4 md:grid-cols-2 md:gap-8">
          {/* Honeypot: people never see it, bots fill it in */}
          <input type="text" name="website" className="hidden" tabIndex={-1} autoComplete="off" />

          {/* ===== Product choice ===== */}
          <div className="md:col-span-2">
            {showPicker && (
              <div className="lp-card rounded-lg border bg-white p-3 shadow-sm md:rounded-xl md:p-6">
                <h3 className="mb-3 text-base font-semibold md:text-lg" style={brand}>
                  {multi ? t["choose-heading-multiple"] : t["choose-heading-single"]}
                </h3>

                <div className="lp-list">
                  {items.map((it) => {
                    const on = Boolean(selected[it.id]);
                    const off = it.max < 1;

                    return (
                      <div
                        key={it.id}
                        className={`lp-row ${off ? "lp-row-off" : ""} ${on ? "lp-row-on" : ""}`}
                        onClick={(e) => {
                          if (e.target.tagName === "INPUT" || e.target.closest("[data-qty-box]") || off) return;
                          toggleItem(it.id);
                        }}
                      >
                        <input
                          type={multi ? "checkbox" : "radio"}
                          className="lp-check lp-pick h-5 w-5 shrink-0 cursor-pointer"
                          checked={on}
                          disabled={off}
                          onChange={() => toggleItem(it.id)}
                        />

                        {it.image ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={it.image} alt="" className="lp-item-img" loading="lazy" />
                        ) : (
                          <div className="lp-item-img" />
                        )}

                        <div className="min-w-0 flex-1 text-sm font-semibold md:text-base" style={heading}>
                          {it.name}
                          {off && <div className="text-xs font-semibold text-red-700">{t["out-of-stock"]}</div>}
                        </div>

                        {showQty && (
                          <div className="lp-qty" data-qty-box>
                            <button
                              type="button"
                              aria-label={t["qty-decrease"]}
                              disabled={off || (qtys[it.id] ?? 1) <= 1}
                              onClick={() => changeQty(it.id, -1, true)}
                            >
                              −
                            </button>
                            <span>{qtys[it.id] ?? 1}</span>
                            <button
                              type="button"
                              aria-label={t["qty-increase"]}
                              disabled={off || (qtys[it.id] ?? 1) >= it.max}
                              onClick={() => changeQty(it.id, 1, true)}
                            >
                              +
                            </button>
                          </div>
                        )}

                        <div className="lp-row-price">{formatShort(it.price * (qtys[it.id] ?? 1))}</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {items.every((i) => i.max < 1) && (
              <p className="mt-3 text-sm font-semibold text-red-700">{t["all-out-of-stock"]}</p>
            )}

            {itemsError && (
              <p ref={itemsErrorRef} id="items-error" className="mt-3 text-sm font-semibold text-red-700">
                {t["select-product-error"]}
              </p>
            )}
          </div>

          {/* ===== Customer details ===== (phone: under the order summary, md and up: left column) */}
          <div className="lp-card order-2 flex flex-col gap-3 rounded-lg border bg-white p-4 shadow-sm transition-shadow duration-300 hover:shadow-md md:gap-4 md:rounded-xl md:p-6">
            <div>
              <label htmlFor="customer-name" className="mb-1 block text-sm font-semibold md:text-base" style={heading}>
                {t.name} <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                id="customer-name"
                name="customer_name"
                autoComplete="name"
                value={form.name}
                onChange={onField("name")}
                onFocus={trackAddToCart}
                placeholder={t["name-placeholder"]}
                required
                className="w-full rounded border p-3 text-base md:p-4"
              />
            </div>

            <div>
              <label htmlFor="phone-input" className="mb-1 block text-sm font-semibold md:text-base" style={heading}>
                {t.phone} <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                id="phone-input"
                name="customer_phone"
                ref={phoneRef}
                inputMode="tel"
                autoComplete="tel"
                value={form.phone}
                onChange={onPhone}
                onFocus={trackAddToCart}
                placeholder={t["phone-placeholder"]}
                required
                className={`w-full rounded border p-3 text-base md:p-4 ${phoneBad ? "border-red-500" : ""}`}
              />
              {phoneBad && <p id="phone-warning" className="mt-1 text-xs text-red-600">{t["phone-warning"]}</p>}
            </div>

            <div>
              <label htmlFor="district-select" className="mb-1 block text-sm font-semibold md:text-base" style={heading}>
                {t.district}
              </label>
              <select
                id="district-select"
                name="district"
                value={form.district}
                onChange={onField("district")}
                onFocus={trackAddToCart}
                className="w-full rounded border p-3 text-base md:p-4"
              >
                <option value="">{t["district-placeholder"]}</option>
                {page.districts.map((d) => (
                  <option key={d.code} value={d.code}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="customer-address" className="mb-1 block text-sm font-semibold md:text-base" style={heading}>
                {t.address} <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                id="customer-address"
                name="customer_address"
                autoComplete="street-address"
                value={form.address}
                onChange={onField("address")}
                onFocus={trackAddToCart}
                placeholder={t["address-placeholder"]}
                required
                className="w-full rounded border p-3 text-base md:p-4"
              />
            </div>

            <div>
              <label className="flex cursor-pointer select-none items-start gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={wantsEmail}
                  onChange={(e) => {
                    setWantsEmail(e.target.checked);
                    setEmailTouched(false);
                  }}
                  className="lp-check mt-0.5 h-4 w-4 shrink-0 cursor-pointer"
                />
                <span>{t["email-optin"]}</span>
              </label>

              {wantsEmail && (
                <div className="mt-3">
                  <label htmlFor="customer-email" className="mb-1 block text-sm font-semibold md:text-base" style={heading}>
                    {t.email} <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="email"
                    id="customer-email"
                    name="customer_email"
                    ref={emailRef}
                    inputMode="email"
                    autoComplete="email"
                    autoCapitalize="none"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    onBlur={() => email && setEmailTouched(true)}
                    onFocus={trackAddToCart}
                    placeholder={t["email-placeholder"]}
                    aria-invalid={Boolean(emailIssue)}
                    className={`w-full rounded border p-3 text-base md:p-4 ${emailIssue ? "border-red-500" : ""}`}
                  />
                  {emailIssue && (
                    <p role="alert" className="mt-1 text-xs text-red-600">
                      {t[EMAIL_ERROR_TEXT[emailIssue]]}
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* ===== Order summary + confirm block =====
              Phone: the summary comes above the fields, the confirm block (payment, terms, button) under them.
              md and up: one card in the right column. */}
          <div className="lp-card contents md:block md:rounded-xl md:border md:bg-white md:p-6 md:shadow-sm md:transition-shadow md:duration-300 md:hover:shadow-md">
          <div className="lp-card order-1 rounded-lg border bg-white p-4 shadow-sm md:order-none md:rounded-none md:border-0 md:bg-transparent md:p-0 md:shadow-none">
            <h3 className="mb-3 font-semibold" style={brand}>
              {t["your-order"]}
            </h3>

            <div id="order-lines" className="mb-1">
              {list.length === 0 && <div className="mb-2 border-b pb-2 text-sm">{t["no-selection"]}</div>}

              {list.map((i) => (
                <div key={i.id} className="mb-2 flex items-center gap-3 border-b pb-2 text-base">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {i.image && <img src={i.image} alt="" className="lp-sum-img" />}

                  <div className="min-w-0 flex-1">
                    {i.max > 1 ? (
                      <>
                        <div>{i.name}</div>
                        <div className="lp-qty-inline">
                          <button
                            type="button"
                            aria-label={t["qty-decrease"]}
                            disabled={i.qty <= 1}
                            onClick={() => changeQty(i.id, -1, false)}
                          >
                            −
                          </button>
                          <span>{i.qty}</span>
                          <button
                            type="button"
                            aria-label={t["qty-increase"]}
                            disabled={i.qty >= i.max}
                            onClick={() => changeQty(i.id, 1, false)}
                          >
                            +
                          </button>
                        </div>
                      </>
                    ) : (
                      `${i.name} × ${i.qty}`
                    )}
                  </div>

                  <div>{formatTaka(i.price * i.qty)}</div>
                </div>
              ))}
            </div>

            <div className="mb-1 flex justify-between text-base">
              <span>{t.subtotal}</span>
              <span id="subtotal-display">{formatTaka(subtotal)}</span>
            </div>

            <div className="mb-2 flex justify-between text-base">
              <span>{t["delivery-charge"]}</span>
              <span id="shipping-charge-display">{formatTaka(shipping)}</span>
            </div>

            <div className="flex justify-between border-t pt-2 text-lg font-bold" style={heading}>
              <span>{t["grand-total"]}</span>
              <span id="grand-total-display">{formatTaka(subtotal + shipping)}</span>
            </div>

          </div>

          <div className="order-3 md:order-none">
            <div className="lp-cod mb-4 rounded p-3 text-sm md:mt-4">
              <strong>{t["cod-title"]}</strong>
              <br />
              {t["cod-text"]}
            </div>

            <label className="flex cursor-pointer select-none items-start gap-2">
              <input
                type="checkbox"
                name="agree_to_terms"
                defaultChecked
                required
                className="lp-check mt-0.5 h-4 w-4 shrink-0 cursor-pointer"
              />
              <span className="text-left text-xs">
                {t["agree-prefix"]}{" "}
                <a href={`/${page.locale}/terms-conditions`} target="_blank" rel="noreferrer" className="lp-link">
                  {t.terms}
                </a>{" "}
                {t["agree-and"]}{" "}
                <a href={`/${page.locale}/policies`} target="_blank" rel="noreferrer" className="lp-link">
                  {t.policies}
                </a>{" "}
                {t["agree-suffix"]}
              </span>
            </label>

            <button
              type="submit"
              id="submit-btn"
              disabled={submitting}
              className="lp-submit mt-4 flex w-full items-center justify-center rounded px-6 py-3 text-base font-semibold shadow-md transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg disabled:opacity-60 md:rounded-lg md:py-4 md:text-lg"
            >
              {t.submit}
            </button>
          </div>
          </div>
        </form>
      </div>
    </section>
  );
}
