"use server";

import { redirect } from "next/navigation";
import { getAuthTexts } from "@/lib/auth-texts";
import { customerApi, getCustomerToken } from "@/lib/customer";
import { isLocale } from "@/lib/i18n";
import { PACKAGE_CONDITIONS, RESOLUTIONS, RMA_ACTIONS, rmaIdOf } from "@/lib/rma";

async function readLang(formData) {
  const lang = String(formData.get("lang") ?? "");
  return (await isLocale(lang)) ? lang : null;
}

const digits = (value) => (/^\d+$/.test(String(value ?? "").trim()) ? String(value).trim() : "");

// Bagisto no longer accepts this token: clear the cookies and sign in again.
function expired(lang) {
  redirect(`/api/auth/reset?lang=${lang}`);
}

// Raises a new request for one item of an order (no pictures). The answers to the form's own extra
// fields arrive as field_<id> (one value, or several for a choice of many).
export async function createReturnAction(_previous, formData) {
  const lang = await readLang(formData);
  const t = await getAuthTexts(lang ?? "en");
  if (!lang) return { error: t.rma.errors.createFailed };

  const token = await getCustomerToken();
  if (!token) redirect(`/${lang}/login`);

  const orderId = digits(formData.get("orderId"));
  const itemId = digits(formData.get("orderItemId"));
  const quantity = digits(formData.get("quantity"));
  const reasonId = digits(formData.get("reasonId"));
  const resolution = String(formData.get("resolution") ?? "");
  const condition = String(formData.get("condition") ?? "");
  const information = String(formData.get("information") ?? "").trim().slice(0, 2000);

  if (!orderId || !itemId) return { error: t.rma.errors.item };
  if (!quantity || Number(quantity) < 1) return { error: t.rma.errors.quantity };
  if (!RESOLUTIONS.includes(resolution)) return { error: t.rma.errors.resolution };
  if (!reasonId) return { error: t.rma.errors.reason };
  if (condition && !PACKAGE_CONDITIONS.includes(condition)) return { error: t.rma.errors.condition };
  if (formData.get("agreement") !== "1") return { error: t.rma.errors.agreement };

  const custom = {};
  for (const [key, value] of formData.entries()) {
    const id = /^field_(\d+)$/.exec(key)?.[1];
    const text = String(value ?? "").trim();
    if (!id || !text) continue;

    custom[id] = id in custom ? [].concat(custom[id], text) : text;
  }

  let answer = null;
  let failure = null;
  try {
    answer = await customerApi("/returns", {
      method: "POST",
      body: {
        order_id: Number(orderId),
        order_item_id: Number(itemId),
        rma_qty: Number(quantity),
        resolution_type: resolution,
        rma_reason_id: Number(reasonId),
        ...(information ? { information } : {}),
        ...(condition ? { package_condition: condition } : {}),
        ...(Object.keys(custom).length ? { custom_attributes: custom } : {}),
        agreement: true,
      },
      token,
      locale: lang,
    });
  } catch (error) {
    failure = error;
  }

  if (failure) {
    if (failure.status === 401) expired(lang);
    console.error("create return failed", failure.status ?? "", failure.message, failure.detail ?? "");
    return { error: t.rma.errors.createFailed };
  }

  const id = rmaIdOf(answer);
  redirect(id ? `/${lang}/account/rma/${id}?done=created` : `/${lang}/account/rma`);
}

// Cancel, close (solved) or reopen one of the customer's own requests.
export async function changeReturnAction(formData) {
  const lang = await readLang(formData);
  if (!lang) return;

  const token = await getCustomerToken();
  if (!token) redirect(`/${lang}/login`);

  const id = digits(formData.get("id"));
  const action = String(formData.get("action") ?? "");
  let done = "failed";

  if (id && RMA_ACTIONS.includes(action)) {
    try {
      await customerApi(`/returns/${id}/${action}`, { method: "POST", body: {}, token, locale: lang });
      done = action;
    } catch (error) {
      if (error.status === 401) expired(lang);
      console.error(`${action} return failed`, error.status ?? "", error.message, error.detail ?? "");
    }
  }

  redirect(`/${lang}/account/rma/${id || ""}?done=${done}`);
}

// Sends a message on a request (text only).
export async function sendReturnMessageAction(_previous, formData) {
  const lang = await readLang(formData);
  const t = await getAuthTexts(lang ?? "en");
  if (!lang) return { error: t.rma.errors.messageFailed };

  const token = await getCustomerToken();
  if (!token) redirect(`/${lang}/login`);

  const id = digits(formData.get("id"));
  const message = String(formData.get("message") ?? "").trim().slice(0, 2000);

  if (!id) return { error: t.rma.errors.messageFailed };
  if (!message) return { error: t.rma.errors.messageEmpty };

  let failure = null;
  try {
    await customerApi("/return-messages", {
      method: "POST",
      body: { return_id: Number(id), message },
      token,
      locale: lang,
    });
  } catch (error) {
    failure = error;
  }

  if (failure) {
    if (failure.status === 401) expired(lang);
    console.error("send return message failed", failure.status ?? "", failure.message, failure.detail ?? "");
    return { error: t.rma.errors.messageFailed };
  }

  redirect(`/${lang}/account/rma/${id}?done=message`);
}
