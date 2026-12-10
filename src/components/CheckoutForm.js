"use client";

import { placeOrder, quoteDelivery } from "@/actions/checkout";
import { captureCheckoutLead } from "@/actions/lead";
import Photo from "@/components/Photo";
import { announceCart } from "@/lib/cart-events";
import {
  emailProblem,
  normalizePhone,
  phoneProblem,
  validateCheckout,
} from "@/lib/checkout";
import { leadBrowserData, leadSessionKey } from "@/lib/lead-client";
import { formatPrice } from "@/lib/product";
import { trackInitiateCheckout } from "@/lib/tracking-client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import CouponBox from "./CouponBox";
import { TruckIcon } from "./icons";

// Colourful fields: teal border with a thicker bottom edge.
const input =
  "w-full rounded-xl border border-brand-alt border-b-[3px] bg-page px-4 py-2.5 text-heading outline-none focus:border-brand focus:ring-2 focus:ring-brand-alt/30";

const buttonClass =
  "w-full rounded-lg bg-brand px-6 py-3 font-semibold text-white hover:bg-brand-alt disabled:opacity-60";

export default function CheckoutForm({
  lang,
  labels,
  districts,
  summary,
  initial,
  coupon,
  couponLabels,
  buyNow = false,
}) {
  const router = useRouter();
  // A signed-in customer comes with name, mobile number and (if there is a past order) district and address.
  const [values, setValues] = useState({
    name: initial?.name ?? "",
    phone: initial?.phone ?? "",
    district: initial?.district ?? "",
    address: initial?.address ?? "",
  });
  const [phoneTouched, setPhoneTouched] = useState(false);
  // A signed-in customer with a real e-mail on the account is not asked: that address is used.
  const knownEmail = initial?.email ?? "";
  const [wantsEmail, setWantsEmail] = useState(false);
  const [email, setEmail] = useState("");
  const [emailTouched, setEmailTouched] = useState(false);
  const [agree, setAgree] = useState(true);
  const [consentError, setConsentError] = useState(false);
  const [failed, setFailed] = useState(null);
  const [delivery, setDelivery] = useState({ status: "loading", price: 0 });
  const [pending, start] = useTransition();
  const latest = useRef("");
  const checkoutTracked = useRef(false);

  // ---- Lead capture: saves the half-filled form shortly after the customer stops typing ----
  // The delayed save reads the newest values through "newest"; once the order is being placed it stops.
  const captureTimer = useRef(null);
  const ordering = useRef(false);
  const newest = useRef({});
  newest.current = { values, email, knownEmail, wantsEmail };

  function scheduleCapture() {
    clearTimeout(captureTimer.current);
    captureTimer.current = setTimeout(() => {
      if (ordering.current) return;
      const { values: v, email: e, knownEmail: known, wantsEmail: wants } = newest.current;
      const place = districts.find((d) => d.code === v.district);

      captureCheckoutLead({
        session_key: leadSessionKey(),
        phone: v.phone.trim(),
        email: known || (wants ? e.trim() : ""),
        first_name: v.name.trim(),
        address: v.address.trim(),
        district: place?.name ?? "",
        cart_items: summary.trackItems.map((i) => ({
          name: i.name,
          qty: i.quantity,
          price: i.price,
        })),
        cart_total: summary.subtotal - summary.discount,
        ...leadBrowserData(),
      }).catch(() => {});
    }, 2200);
  }

  useEffect(() => {
    // A signed-in customer comes with the number filled in: that is already a lead.
    if (initial?.phone) scheduleCapture();
    return () => clearTimeout(captureTimer.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const set = (field) => (event) => {
    setValues((v) => ({ ...v, [field]: event.target.value }));
    scheduleCapture();
  };

  // Asks the shop for the delivery charge. An empty district gives the default (highest) charge.
  async function quote(district) {
    latest.current = district;
    setDelivery({ status: "loading", price: 0 });
    const result = await quoteDelivery({ lang, district, buyNow });
    if (latest.current !== district) return; // the visitor already picked another district
    setDelivery(
      result.ok
        ? { status: "ready", price: result.price }
        : { status: "unknown", price: 0 },
    );
  }

  useEffect(() => {
    quote(values.district); // "" gives the default charge; a filled-in district gives its own
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // InitiateCheckout / begin_checkout once, as soon as the first digits of the phone number are in
  // (same rule as the landing pages). A signed-in customer comes with the number filled in, so it fires at once.
  useEffect(() => {
    if (checkoutTracked.current) return;
    if (normalizePhone(values.phone).replace(/\D/g, "").length < 5) return;
    checkoutTracked.current = true;
    trackInitiateCheckout(summary.trackItems);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [values.phone]);

  function onDistrict(event) {
    const district = event.target.value;
    setValues((v) => ({ ...v, district }));
    quote(district);
    scheduleCapture();
  }

  // Warns while typing about mistakes typing more cannot fix; reports an unfinished number once the field is left.
  const phoneIssue = phoneProblem(values.phone, phoneTouched);
  const emailIssue =
    wantsEmail && !knownEmail ? emailProblem(email, emailTouched) : null;

  // Only the phone number and the terms checkbox can stop the order (and the e-mail, but only when the
  // customer ticked the box to give one). Name, district and address are asked for but never block it.
  function onSubmit(event) {
    event.preventDefault();
    setPhoneTouched(true);
    setEmailTouched(true);
    setFailed(null);
    setConsentError(!agree);

    const emailToSend = knownEmail || (wantsEmail ? email.trim() : "");
    const problems = validateCheckout({
      phone: values.phone,
      email: emailToSend,
      wantsEmail: wantsEmail && !knownEmail,
    });
    if (!agree || Object.keys(problems).length) return;

    // No lead is saved while the order is being placed (a late save would bring the lead back).
    clearTimeout(captureTimer.current);
    ordering.current = true;

    start(async () => {
      const result = await placeOrder({
        lang,
        ...values,
        email: emailToSend,
        buyNow,
      });
      if (!result.ok) ordering.current = false;
      if (result.ok) {
        // A "buy now" order does not touch the normal cart, so its badge stays as it is.
        if (!buyNow) announceCart(0);
        const query = result.orderNo
          ? `?o=${encodeURIComponent(result.orderNo)}`
          : "";
        router.push(`/${lang}/order-success${query}`);
      } else {
        setFailed(result.reason === "empty" ? "emptyCart" : "failed");
      }
    });
  }

  const total = summary.subtotal - summary.discount + delivery.price;
  const row = "flex items-center justify-between";
  const label = "mb-1 block font-semibold text-heading";
  const star = (
    <span aria-hidden="true" className="text-red-600">
      {" "}
      *
    </span>
  );
  const link = "font-medium text-brand underline hover:text-brand-alt";

  const submit = (
    <button type="submit" disabled={pending} className={buttonClass}>
      {pending ? labels.placing : labels.placeOrder}
    </button>
  );

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="grid gap-8 pb-20 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:gap-10 lg:pb-0"
    >
      <div className="space-y-5">
        <h2 className="text-xl font-bold text-heading">{labels.details}</h2>

        <div>
          <label htmlFor="co-name" className={label}>
            {labels.name}
          </label>
          <input
            id="co-name"
            value={values.name}
            onChange={set("name")}
            autoComplete="name"
            className={input}
          />
        </div>

        <div>
          <label htmlFor="co-phone" className={label}>
            {labels.phone}
            {star}
          </label>
          <input
            id="co-phone"
            type="tel"
            inputMode="tel"
            value={values.phone}
            onChange={set("phone")}
            onBlur={() => values.phone && setPhoneTouched(true)}
            autoComplete="tel"
            aria-invalid={Boolean(phoneIssue)}
            className={input}
          />
          {phoneIssue && (
            <p role="alert" className="mt-1 text-sm text-red-600">
              {labels.errors[phoneIssue]}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="co-district" className={label}>
            {labels.district}
            {star}
          </label>
          <select
            id="co-district"
            value={values.district}
            onChange={onDistrict}
            className={input}
          >
            <option value="">{labels.chooseDistrict}</option>
            {districts.map((d) => (
              <option key={d.code} value={d.code}>
                {d.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="co-address" className={label}>
            {labels.address}
            {star}
          </label>
          <input
            id="co-address"
            type="text"
            value={values.address}
            onChange={set("address")}
            autoComplete="street-address"
            className={input}
          />
        </div>

        {/* A copy of the order by e-mail is optional: the box is off, and the e-mail field opens only when it is ticked. */}
        {!knownEmail && (
          <div>
            <label className="flex cursor-pointer items-start gap-2 text-sm">
              <input
                type="checkbox"
                checked={wantsEmail}
                onChange={(e) => {
                  setWantsEmail(e.target.checked);
                  setEmailTouched(false);
                }}
                className="mt-0.5 h-4 w-4 shrink-0 accent-brand"
              />
              <span>{labels.emailOptIn}</span>
            </label>

            {wantsEmail && (
              <div className="mt-3">
                <label htmlFor="co-email" className={label}>
                  {labels.emailField}
                  {star}
                </label>
                <input
                  id="co-email"
                  type="email"
                  inputMode="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    scheduleCapture();
                  }}
                  onBlur={() => email && setEmailTouched(true)}
                  autoComplete="email"
                  autoCapitalize="none"
                  aria-invalid={Boolean(emailIssue)}
                  className={input}
                />
                {emailIssue && (
                  <p role="alert" className="mt-1 text-sm text-red-600">
                    {labels.errors[emailIssue]}
                  </p>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      <aside className="h-fit rounded-xl border border-subtle p-5">
        <h2 className="mb-4 text-xl font-bold text-heading">
          {labels.summary}
        </h2>

        <ul className="divide-y divide-subtle">
          {summary.items.map((item) => (
            <li key={item.id} className="flex items-center gap-3 py-3">
              {item.image && (
                <Photo
                  src={item.image}
                  alt=""
                  width={64}
                  height={64}
                  sizes="64px"
                  className="h-16 w-16 rounded-lg object-cover"
                />
              )}
              <p className="line-clamp-2 min-w-0 flex-1 text-heading">
                {item.name}
              </p>
              <p className="whitespace-nowrap font-semibold text-heading">
                {item.totalText}{" "}
                <span className="font-normal">× {item.quantityText}</span>
              </p>
            </li>
          ))}
        </ul>

        {coupon?.show && (
          <CouponBox
            lang={lang}
            applied={coupon.applied}
            labels={couponLabels}
            buyNow={buyNow}
            className="mt-3 border-t border-subtle pt-3"
          />
        )}

        <div className="mt-3 space-y-2 border-t border-subtle pt-3">
          <div className={row}>
            <span>{labels.subtotal}</span>
            <span className="font-semibold text-heading">
              {formatPrice(summary.subtotal, lang)}
            </span>
          </div>
          {summary.discount > 0 && (
            <div className={row}>
              <span>{labels.discount}</span>
              <span className="font-semibold text-brand-alt">
                −{formatPrice(summary.discount, lang)}
              </span>
            </div>
          )}
          <div className={row}>
            <span>{labels.delivery}</span>
            <span className="font-semibold text-heading">
              {delivery.status === "ready"
                ? formatPrice(delivery.price, lang)
                : delivery.status === "loading"
                  ? labels.calculating
                  : "—"}
            </span>
          </div>
          {!values.district && delivery.status === "ready" && (
            <p className="text-sm">{labels.deliveryHint}</p>
          )}
          <div className={`${row} border-t border-subtle pt-3`}>
            <span className="text-lg font-semibold text-heading">
              {labels.total}
            </span>
            <span className="text-2xl font-bold text-brand">
              {formatPrice(total, lang)}
            </span>
          </div>
        </div>

        {/* Payment method, then the terms checkbox, then the button. */}
        <div className="mt-5 flex items-center gap-3 rounded-xl border border-subtle p-4">
          <TruckIcon className="h-6 w-6 shrink-0 text-heading" />
          <div>
            <p className="font-semibold text-heading">{labels.cod}</p>
            <p className="text-sm">{labels.codText}</p>
          </div>
        </div>

        <label className="mt-4 flex cursor-pointer items-start gap-2 text-sm">
          <input
            type="checkbox"
            checked={agree}
            onChange={(e) => {
              setAgree(e.target.checked);
              setConsentError(false);
            }}
            className="mt-0.5 h-4 w-4 shrink-0 accent-brand"
          />
          <span>
            {labels.consentBefore}{" "}
            <Link
              href={`/${lang}/terms-conditions`}
              target="_blank"
              className={link}
            >
              {labels.consentTerms}
            </Link>{" "}
            {labels.consentAnd}{" "}
            <Link
              href={`/${lang}/pages/policies`}
              target="_blank"
              className={link}
            >
              {labels.consentPolicies}
            </Link>{" "}
            {labels.consentAfter}
          </span>
        </label>
        {consentError && (
          <p role="alert" className="mt-1 text-sm text-red-600">
            {labels.consentRequired}
          </p>
        )}

        {failed && (
          <p role="alert" className="mt-4 text-sm font-semibold text-red-600">
            {failed === "emptyCart" ? labels.emptyCart : labels.failed}
          </p>
        )}

        {/* Desktop: the button sits under the summary. */}
        <div className="mt-4 hidden lg:block">{submit}</div>
      </aside>

      {/* Phone: the button floats at the bottom of the screen. Removed border-t border-subtle bg-white p-3 shadow-[0_-4px_12px_rgba(0,0,0,0.08)] to remove border*/}
      <div className="fixed inset-x-0 bottom-5 z-40 lg:hidden">{submit}</div>
    </form>
  );
}
