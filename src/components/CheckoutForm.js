"use client";

import { updateCheckoutItem } from "@/actions/cart";
import { placeOrder, quoteDelivery } from "@/actions/checkout";
import { captureCheckoutLead } from "@/actions/lead";
import Photo from "@/components/Photo";
import { announceCart } from "@/lib/cart-events";
import {
  emailProblem,
  isValidPhone,
  normalizePhone,
  phoneProblem,
  validateCheckout,
} from "@/lib/checkout";
import { ensureDeviceHash } from "@/lib/device-hash";
import { leadBrowserData, leadSessionKey } from "@/lib/lead-client";
import { formatPrice } from "@/lib/product";
import { trackInitiateCheckout } from "@/lib/tracking-client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import CouponBox from "./CouponBox";

// Colourful fields: teal border with a thicker bottom edge.
const input =
  "w-full rounded-xl border border-brand-alt border-b-[3px] bg-page px-4 py-2.5 text-heading outline-none focus:border-brand focus:ring-2 focus:ring-brand-alt/30";

const buttonClass =
  "w-full rounded-lg bg-brand px-6 py-3 font-semibold text-white hover:bg-brand-alt disabled:opacity-60";

const step =
  "px-3 py-1 text-lg leading-none text-brand disabled:opacity-40";

export default function CheckoutForm({
  lang,
  labels,
  districts,
  summary,
  initial,
  coupon,
  couponLabels,
  qtyLabels,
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
  // "initial" exists only for a signed-in customer.
  const isMember = Boolean(initial);
  // A signed-in customer with a real e-mail on the account is not asked: that address is used.
  const knownEmail = initial?.email ?? "";
  // The e-mail is optional and always visible (marked "Optional"). A guest who gives a valid one
  // is offered an account (needs a password); without a password it is only a copy of the order.
  const [email, setEmail] = useState("");
  const [emailTouched, setEmailTouched] = useState(false);
  const [createAccount, setCreateAccount] = useState(false);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [passwordTouched, setPasswordTouched] = useState(false);
  const [agree, setAgree] = useState(true);
  const [consentError, setConsentError] = useState(false);
  const [failed, setFailed] = useState(null);
  // The order guard's own message (blocked, or an order of this product is still open).
  const [guardMessage, setGuardMessage] = useState("");
  const guardBox = useRef(null);
  const [delivery, setDelivery] = useState({ status: "loading", price: 0 });
  const [pending, start] = useTransition();
  const [qtyBusy, startQty] = useTransition();
  const latest = useRef("");
  const checkoutTracked = useRef(false);

  // ---- Lead capture: saves the half-filled form shortly after the customer stops typing ----
  // The delayed save reads the newest values through "newest"; once the order is being placed it stops.
  const captureTimer = useRef(null);
  const ordering = useRef(false);
  const newest = useRef({});
  newest.current = { values, email, knownEmail };

  function scheduleCapture() {
    clearTimeout(captureTimer.current);
    captureTimer.current = setTimeout(() => {
      if (ordering.current) return;
      const { values: v, email: e, knownEmail: known } = newest.current;
      // অসম্পূর্ণ মোবাইল নম্বর হলে লিড পাঠানো হবে না।
      if (!isValidPhone(v.phone)) return;
      const place = districts.find((d) => d.code === v.district);

      captureCheckoutLead({
        session_key: leadSessionKey(),
        phone: v.phone.trim(),
        email: known || (emailProblem(e, true) ? "" : e.trim()),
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

  // Quantity buttons of the order summary. The server action refreshes this page with the new totals;
  // the delivery charge is asked for again afterwards, and the order button waits until all of it is done.
  function changeQty(item, quantity) {
    if (qtyBusy || quantity < 1 || quantity > 99) return;
    setFailed(null);

    startQty(async () => {
      const result = await updateCheckoutItem({
        itemId: item.id,
        quantity,
        lang,
        buyNow,
      });

      if (!result.ok) {
        setFailed("qty");
        return;
      }
      // A "buy now" cart does not touch the normal cart, so its badge stays as it is.
      if (!buyNow) announceCart(result.count);
      await quote(values.district);
      scheduleCapture();
    });
  }

  // Warns while typing about mistakes typing more cannot fix; reports an unfinished number once the field is left.
  const phoneIssue = phoneProblem(values.phone, phoneTouched);
  // The e-mail is optional: an empty field is never a problem.
  const emailIssue =
    !knownEmail && email.trim() ? emailProblem(email, emailTouched) : null;
  // The account offer shows for a guest once the e-mail looks right.
  const canOfferAccount =
    !isMember && !knownEmail && email.trim() !== "" && !emailProblem(email, true);
  const wantsAccount = canOfferAccount && createAccount;
  const passwordIssue =
    wantsAccount && passwordTouched && password.length < 6
      ? "passwordShort"
      : null;

  // Only the phone number and the terms checkbox can stop the order (and the e-mail, when one is typed,
  // and the password, when an account is asked for). Name, district and address are asked for but never block it.
  function onSubmit(event) {
    event.preventDefault();
    setPhoneTouched(true);
    setEmailTouched(true);
    setPasswordTouched(true);
    setFailed(null);
    setConsentError(!agree);

    const emailToSend = knownEmail || email.trim();
    const problems = validateCheckout({
      phone: values.phone,
      email: emailToSend,
    });
    const passwordBad = wantsAccount && password.length < 6;
    if (!agree || Object.keys(problems).length || passwordBad) return;

    // No lead is saved while the order is being placed (a late save would bring the lead back).
    clearTimeout(captureTimer.current);
    ordering.current = true;

    start(async () => {
      const result = await placeOrder({
        lang,
        ...values,
        email: emailToSend,
        buyNow,
        createAccount: wantsAccount,
        password: wantsAccount ? password : "",
        deviceHash: ensureDeviceHash(),
      });
      if (!result.ok) ordering.current = false;
      if (result.ok) {
        // A "buy now" order does not touch the normal cart, so its badge stays as it is.
        if (!buyNow) announceCart(0);
        const query = new URLSearchParams();
        if (result.orderNo) query.set("o", result.orderNo);
        if (result.orderId && result.thankYouToken) {
          query.set("order", String(result.orderId));
          query.set("token", result.thankYouToken);
        }
        if (result.account && result.account !== "none")
          query.set("acc", result.account);
        const text = query.toString();
        router.push(`/${lang}/order-success${text ? `?${text}` : ""}`);
      } else {
        setGuardMessage(result.reason === "guard" ? String(result.message ?? "") : "");
        setFailed(
          result.reason === "empty"
            ? "emptyCart"
            : result.reason === "guard"
              ? "guard"
              : "failed",
        );
      }
    });
  }

  // The guard's message sits at the top of the form: bring it into view.
  useEffect(() => {
    if (failed === "guard") {
      guardBox.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [failed]);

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
  // After signing in at the login page the customer comes back to this same checkout (also in "buy now" mode).
  const backTo = `/${lang}/checkout${buyNow ? "?mode=buy-now" : ""}`;

  const submit = (
    <button
      type="submit"
      disabled={pending || qtyBusy}
      className={buttonClass}
    >
      {pending ? labels.placing : labels.placeOrder}
    </button>
  );

  const failedText =
    failed === "emptyCart"
      ? labels.emptyCart
      : failed === "qty"
        ? labels.qtyFailed
        : failed === "guard"
          ? guardMessage || labels.failed
          : labels.failed;

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="grid gap-8 pb-20 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:gap-10 lg:pb-0"
    >
      {failed === "guard" && (
        <div
          ref={guardBox}
          role="alert"
          className="whitespace-pre-line rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700 lg:col-span-2"
        >
          {failedText}
        </div>
      )}
      <div className="space-y-5">
        <div>
          <h2 className="text-xl font-bold text-heading">{labels.details}</h2>
          {!isMember && (
            <p className="mt-1 text-sm">
              {labels.loginPrompt}{" "}
              <Link
                href={`/${lang}/login?next=${encodeURIComponent(backTo)}`}
                className={link}
              >
                {labels.loginLink}
              </Link>
            </p>
          )}
        </div>

        <div>
          <label htmlFor="co-name" className={label}>
            {labels.name}
            {star}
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

        {/* The e-mail is optional and always visible. A valid one opens the offer to create an account. */}
        {!knownEmail && (
          <div>
            <label htmlFor="co-email" className={label}>
              {labels.emailField}
              <span className="ml-2 rounded-full bg-secondary px-2 py-0.5 text-xs font-normal text-body">
                {labels.optional}
              </span>
            </label>
            <input
              id="co-email"
              type="email"
              inputMode="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setEmailTouched(false);
                scheduleCapture();
              }}
              onBlur={() => email && setEmailTouched(true)}
              autoComplete="email"
              autoCapitalize="none"
              aria-invalid={Boolean(emailIssue)}
              className={input}
            />
            {emailIssue ? (
              <p role="alert" className="mt-1 text-sm text-red-600">
                {labels.errors[emailIssue]}
              </p>
            ) : (
              <p className="mt-1 text-sm">{labels.emailHint}</p>
            )}

            {canOfferAccount && (
              <div className="mt-3">
                <label className="flex cursor-pointer items-start gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={createAccount}
                    onChange={(e) => {
                      setCreateAccount(e.target.checked);
                      setPasswordTouched(false);
                      if (!e.target.checked) setPassword("");
                    }}
                    className="mt-0.5 h-4 w-4 shrink-0 accent-brand"
                  />
                  <span>{labels.createAccount}</span>
                </label>

                {createAccount && (
                  <div className="mt-3">
                    <label htmlFor="co-password" className={label}>
                      {labels.accountPassword}
                      {star}
                    </label>
                    <div className="relative">
                      <input
                        id="co-password"
                        type={showPassword ? "text" : "password"}
                        value={password}
                        onChange={(e) => {
                          setPassword(e.target.value);
                          setPasswordTouched(true);
                        }}
                        autoComplete="new-password"
                        aria-invalid={Boolean(passwordIssue)}
                        className={`${input} pr-20`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-pressed={showPassword}
                        className="absolute inset-y-0 right-0 px-4 text-sm font-semibold text-brand hover:text-brand-alt"
                      >
                        {showPassword
                          ? labels.hidePassword
                          : labels.showPassword}
                      </button>
                    </div>
                    {passwordIssue ? (
                      <p role="alert" className="mt-1 text-sm text-red-600">
                        {labels.errors[passwordIssue]}
                      </p>
                    ) : (
                      <p className="mt-1 text-sm">
                        {labels.accountPasswordHint}
                      </p>
                    )}
                  </div>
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

        <ul
          className={`divide-y divide-subtle ${qtyBusy ? "opacity-60" : ""}`}
          aria-busy={qtyBusy}
        >
          {summary.items.map((item) => (
            <li key={item.id} className="flex items-start gap-3 py-3">
              <div className="relative shrink-0">
                {item.image ? (
                  <Photo
                    src={item.image}
                    alt=""
                    width={64}
                    height={64}
                    sizes="64px"
                    className="h-16 w-16 rounded-lg object-cover"
                  />
                ) : (
                  <div className="h-16 w-16 rounded-lg bg-secondary" />
                )}
                <span className="absolute -right-2 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-body px-1 text-xs font-semibold text-white">
                  {item.quantityText}
                </span>
              </div>

              <div className="min-w-0 flex-1">
                <p className="line-clamp-2 text-heading">{item.name}</p>
                <div
                  role="group"
                  aria-label={qtyLabels.quantity}
                  className="mt-2 inline-flex items-center rounded-lg border border-brand"
                >
                  <button
                    type="button"
                    aria-label={qtyLabels.decrease}
                    disabled={qtyBusy || item.quantity <= 1}
                    onClick={() => changeQty(item, item.quantity - 1)}
                    className={step}
                  >
                    −
                  </button>
                  <span className="w-8 text-center text-sm font-semibold text-heading">
                    {item.quantityText}
                  </span>
                  <button
                    type="button"
                    aria-label={qtyLabels.increase}
                    disabled={qtyBusy || item.quantity >= 99}
                    onClick={() => changeQty(item, item.quantity + 1)}
                    className={step}
                  >
                    +
                  </button>
                </div>
              </div>

              <p className="whitespace-nowrap font-semibold text-heading">
                {item.totalText}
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

        {/* Payment method (cash on delivery is the only one for now), then the terms checkbox, then the button. */}
        <h3 className="mb-2 mt-5 font-semibold text-heading">
          {labels.paymentTitle}
        </h3>
        <label className="flex items-start gap-3 rounded-xl border-2 border-brand p-4">
          <input
            type="radio"
            name="payment"
            checked
            readOnly
            className="mt-1 h-4 w-4 shrink-0 accent-brand"
          />
          <span>
            <span className="block font-semibold text-heading">
              {labels.cod}
            </span>
            <span className="block text-sm">{labels.codText}</span>
          </span>
        </label>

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
            {failedText}
          </p>
        )}

        {/* Desktop: the button sits under the summary. */}
        <div className="mt-4 hidden lg:block">{submit}</div>
      </aside>

      {/* Phone: the button floats at the bottom of the screen. */}
      <div className="fixed inset-x-0 bottom-5 z-40 lg:hidden">{submit}</div>
    </form>
  );
}
