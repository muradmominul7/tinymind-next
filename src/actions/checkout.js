"use server";

import { bagistoFetch } from "@/lib/bagisto";
import {
  BUYNOW_COOKIE,
  cartApi,
  COOKIE_MAX_AGE,
  COUNT_COOKIE,
  TOKEN_COOKIE,
  tokenCookieName,
} from "@/lib/cart";
import {
  ADDRESS_FALLBACK,
  CITY_FALLBACK,
  emailProblem,
  NO_DISTRICT_STATE,
  normalizePhone,
  orderEmail,
  splitName,
  validateCheckout,
} from "@/lib/checkout";
import {
  customerApi,
  getCustomerToken,
  linkOrderToCustomer,
  pickToken,
  setCustomerCookies,
} from "@/lib/customer";
import { districtByCode } from "@/lib/districts";
import { isLocale } from "@/lib/i18n";
import { postLead } from "@/lib/lead-server";
import { attachOrderGuard, checkOrderGuard } from "@/lib/order-guard";
import { saveOrderTracking } from "@/lib/order-tracking";
import { createThankYouToken } from "@/lib/order-thank-you";
import { cookies } from "next/headers";

const PAYMENT_METHOD = "cashondelivery"; // the only payment method for now

const list = (json) => (Array.isArray(json) ? json : (json?.member ?? []));

function log(label, error) {
  console.error(label, error.status ?? "", error.message, error.detail ?? "");
}

function rates(token, lang) {
  return bagistoFetch("/checkout-shipping-methods", {
    headers: { Authorization: `Bearer ${token}` },
    locale: lang,
    revalidate: 0,
  });
}

// Opens an account with the details of the order that was just placed, signs the customer in and attaches
// the order to it. Never throws and never touches the order: false only means "no account".
async function openAccount({ lang, name, phone, email, password, orderId }) {
  const mail = String(email ?? "").trim().toLowerCase();
  if (emailProblem(mail, true) || String(password ?? "").length < 6) return false;

  const { first, last } = splitName(name);

  try {
    await customerApi("/customers", {
      method: "POST",
      body: {
        firstName: first.slice(0, 100),
        lastName: last.slice(0, 100),
        email: mail,
        phone: normalizePhone(phone),
        password,
        confirmPassword: password,
      },
      locale: lang,
    });

    const answer = await customerApi("/customer/login", {
      method: "POST",
      body: { email: mail, password },
      locale: lang,
    });
    const token = answer?.success === false ? null : pickToken(answer);
    if (!token) return false;

    setCustomerCookies(await cookies(), token);
    await linkOrderToCustomer(orderId, token);
    return true;
  } catch (error) {
    log("account after order failed", error);
    return false;
  }
}

// The district is optional. Without one the state is something the delivery rules do not know,
// so the API gives its default delivery charge (the highest one). The district goes into the state only;
// the city stays a placeholder so the admin never shows the district twice.
function placeFields(district) {
  const place = districtByCode(district);
  return {
    billingState: place?.code ?? NO_DISTRICT_STATE,
    billingCity: CITY_FALLBACK, // the district is only in the state; a second copy in the city made couriers read it as the thana
    billingCountry: "BD",
  };
}

// Shows the delivery charge for a district (or the default one when district is "") before the order is placed.
// It saves a throw-away address on the cart; the real one replaces it when the order is placed.
// buyNow = true: the separate "buy now" cart is used instead of the normal cart.
export async function quoteDelivery({ lang, district, buyNow = false }) {
  const token = (await cookies()).get(tokenCookieName(buyNow))?.value;
  if (!(await isLocale(lang)) || !token) return { ok: false };
  if (district && !districtByCode(district)) return { ok: false };

  try {
    await cartApi(
      "/checkout-addresses",
      {
        billingFirstName: "Customer",
        billingLastName: "-",
        billingPhoneNumber: "01000000000",
        billingAddress: ADDRESS_FALLBACK,
        ...placeFields(district),
        useForShipping: true,
      },
      { token, locale: lang },
    );
    const rate = list(await rates(token, lang))[0];
    return rate ? { ok: true, price: Number(rate.price) || 0 } : { ok: false };
  } catch (error) {
    log("quoteDelivery failed", error);
    return { ok: false };
  }
}

export async function placeOrder({
  lang,
  name,
  phone,
  district,
  address,
  email,
  buyNow = false,
  createAccount = false,
  password = "",
  deviceHash = "",
}) {
  if (!(await isLocale(lang))) return { ok: false, reason: "failed" };
  if (district && !districtByCode(district))
    return { ok: false, reason: "failed" };

  // The e-mail is empty unless the customer chose to give one (or is signed in with a real one).
  const errors = validateCheckout({ phone, email });
  if (Object.keys(errors).length) return { ok: false, errors };

  const jar = await cookies();
  const token = jar.get(tokenCookieName(buyNow))?.value;
  if (!token) return { ok: false, reason: "empty" };

  const { first, last } = splitName(name);
  const auth = { token, locale: lang };

  // The order guard (blocked phone / address / device, an active order of the same product, too many tries)
  // answers before anything is placed. If it cannot be reached the order goes on (see lib/order-guard.js).
  const guardCart = await cartApi("/cart", {}, auth).catch(() => null);
  const guard = await checkOrderGuard({
    lang,
    phone,
    deviceHash,
    productIds: (guardCart?.items ?? [])
      .map((line) => Number(line.productId))
      .filter((id) => Number.isInteger(id) && id > 0),
  });
  if (!guard.ok) return { ok: false, reason: "guard", message: guard.message };

  try {
    await cartApi(
      "/checkout-addresses",
      {
        billingFirstName: first.slice(0, 100),
        billingLastName: last.slice(0, 100),
        billingEmail: orderEmail(phone, email),
        billingPhoneNumber: normalizePhone(phone),
        billingAddress:
          String(address ?? "")
            .trim()
            .slice(0, 300) || ADDRESS_FALLBACK,
        ...placeFields(district),
        useForShipping: true,
      },
      auth,
    );

    const rate = list(await rates(token, lang))[0];
    if (!rate) return { ok: false, reason: "failed" };

    await cartApi(
      "/checkout-shipping-methods",
      { shippingMethod: rate.method },
      auth,
    );
    await cartApi(
      "/checkout-payment-methods",
      { paymentMethod: PAYMENT_METHOD },
      auth,
    );
    const order = await cartApi("/checkout-orders", {}, auth);

    // The order response shape was not checked beforehand, so its keys are logged once for the server console.
    console.log(
      "order placed, response keys:",
      Object.keys(order ?? {}).join(","),
    );

    // The cart is closed once it becomes an order: forget its token.
    // A "buy now" order leaves the visitor's normal cart (and its count) alone.
    if (buyNow === true) {
      jar.delete(BUYNOW_COOKIE);
    } else {
      jar.delete(TOKEN_COOKIE);
      jar.set(COUNT_COOKIE, "0", {
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: COOKIE_MAX_AGE,
        httpOnly: false,
      });
    }

    // A signed-in customer: attach the order to the account (a guest order is left as it is).
    await linkOrderToCustomer(order?.orderId ?? order?.id);

    // A guest who asked for an account (e-mail + password on the checkout form) gets one now.
    // A failure (for example an account with this e-mail already exists) never changes the order.
    let account = "none";
    if (createAccount === true && !(await getCustomerToken())) {
      const opened = await openAccount({
        lang,
        name,
        phone,
        email,
        password,
        orderId: order?.orderId ?? order?.id,
      });
      account = opened ? "created" : "failed";
    }

    // Browser data for the Purchase event that is sent later, when the order is confirmed by phone.
    await saveOrderTracking({ orderId: order?.orderId ?? order?.id, lang });

    // The order is placed, so the lead of this phone number is no longer an abandoned checkout.
    // A failure here is only logged: it must never change the result of the order.
    try {
      await postLead("recovered", {
        phone: normalizePhone(phone),
        order_id: order?.orderId ?? order?.id ?? 0,
      });
    } catch (error) {
      log("lead recovered failed", error);
    }

    const orderNo = order?.incrementId ?? null;

    // The signed token that lets the thank-you page show this order's details. Never throws: without it
    // the thank-you page is the short one.
    const orderId = Number(order?.orderId ?? order?.id) || null;
    // The device hash is saved on the order too, so that the guard can find this order later. Neither call throws.
    const [thankYouToken] = orderId
      ? await Promise.all([createThankYouToken(orderId), attachOrderGuard({ orderId, deviceHash, phone })])
      : [null];

    return {
      ok: true,
      orderNo: orderNo === null ? null : String(orderNo),
      account,
      orderId: thankYouToken ? orderId : null,
      thankYouToken,
    };
  } catch (error) {
    log("placeOrder failed", error);
    return { ok: false, reason: "failed" };
  }
}
