"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  checkPassword,
  GENDERS,
  loadOwnProfile,
  pick,
  profileBody,
  profileName,
  REJECTED,
} from "@/lib/account";
import { getAuthTexts } from "@/lib/auth-texts";
import { CITY_FALLBACK, isPlaceholderEmail, splitName } from "@/lib/checkout";
import { customerApi, getCustomerToken, normalizePhone, setCustomerCookies } from "@/lib/customer";
import { districtByCode } from "@/lib/districts";
import { isLocale } from "@/lib/i18n";

async function readLang(formData) {
  const lang = String(formData.get("lang") ?? "");
  return (await isLocale(lang)) ? lang : null;
}

const text = (formData, key) => String(formData.get(key) ?? "").trim().replace(/\s+/g, " ");

// A real date in the past, written as 1990-05-17.
function validBirthDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;

  const date = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) return false;

  return value >= "1900-01-01" && value <= new Date().toISOString().slice(0, 10);
}

// Bagisto no longer accepts this token: clear the cookies and sign in again.
function expired(lang) {
  redirect(`/api/auth/reset?lang=${lang}`);
}

// Changes name, mobile number, gender and date of birth. Gender and date of birth are optional;
// Bagisto ignores an empty value, so once they are given they can be changed but not removed.
export async function updateProfileAction(_previous, formData) {
  const lang = await readLang(formData);
  const t = await getAuthTexts(lang ?? "en");
  if (!lang) return { error: t.errors.server };

  const token = await getCustomerToken();
  if (!token) redirect(`/${lang}/login`);

  const name = text(formData, "name");
  const phoneInput = String(formData.get("phone") ?? "").trim();
  const gender = text(formData, "gender");
  const birthDate = text(formData, "birthDate");
  const keep = { name, phone: phoneInput, gender, birthDate };

  if (!name) return { ...keep, error: t.errors.name };

  const phone = normalizePhone(phoneInput);
  if (!phone) return { ...keep, error: t.errors.phone };

  if (gender && !GENDERS.includes(gender)) return { ...keep, error: t.errors.gender };
  if (birthDate && !validBirthDate(birthDate)) return { ...keep, error: t.errors.birthDate };

  let loaded = null;
  let failure = null;
  try {
    loaded = await loadOwnProfile(token, lang);
  } catch (error) {
    failure = error;
  }

  if (failure?.status === 401) expired(lang);
  if (failure || !loaded) {
    console.error("update profile: profile not available", failure?.status ?? "", failure?.message ?? "");
    return { ...keep, error: t.errors.server };
  }

  const { profile, id } = loaded;
  const changes = { phone };

  // The name is only split again when it was changed, so an untouched name stays as it is.
  if (name !== profileName(profile)) {
    const { first, last } = splitName(name);
    changes.firstName = first;
    changes.lastName = last;
  }
  if (gender) changes.gender = gender;
  if (birthDate) changes.dateOfBirth = birthDate;

  failure = null;
  try {
    await customerApi(`/customer-profile-updates/${id}`, {
      method: "PUT",
      body: profileBody(profile, changes),
      token,
      locale: lang,
    });
  } catch (error) {
    failure = error;
  }

  if (failure) {
    if (failure.status === 401) expired(lang);
    console.error("update profile failed", failure.status ?? "", failure.message, failure.detail ?? "");
    return { ...keep, error: REJECTED.includes(failure.status) ? t.errors.profileInvalid : t.errors.server };
  }

  // The "Hello" card in the frame shows the name: make it read the profile again.
  revalidatePath(`/${lang}/account`, "layout");
  redirect(`/${lang}/account?saved=profile`);
}

// Changes the password. The current password is checked first, then Bagisto checks it again.
export async function changePasswordAction(_previous, formData) {
  const lang = await readLang(formData);
  const t = await getAuthTexts(lang ?? "en");
  if (!lang) return { error: t.errors.server };

  const token = await getCustomerToken();
  if (!token) redirect(`/${lang}/login`);

  const current = String(formData.get("current") ?? "");
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");

  if (!current || !password || !confirm) return { error: t.errors.required };
  if (password.length < 6) return { error: t.errors.passwordShort };
  if (password !== confirm) return { error: t.errors.passwordMismatch };
  if (password === current) return { error: t.errors.passwordSame };

  let loaded = null;
  let failure = null;
  try {
    loaded = await loadOwnProfile(token, lang);
  } catch (error) {
    failure = error;
  }

  if (failure?.status === 401) expired(lang);
  if (failure || !loaded) {
    console.error("change password: profile not available", failure?.status ?? "", failure?.message ?? "");
    return { error: t.errors.server };
  }

  const { profile, id } = loaded;
  const email = String(pick(profile, "email") ?? "");

  // The current password must be right before anything changes.
  let freshToken = null;
  try {
    freshToken = await checkPassword(email, current, lang);
  } catch (error) {
    console.error("change password: password check failed", error.status ?? "", error.message);
    return { error: t.errors.server };
  }
  if (!freshToken) return { error: t.errors.invalidPassword };

  try {
    await customerApi(`/customer-profile-updates/${id}`, {
      method: "PUT",
      body: profileBody(profile, { password, confirmPassword: confirm, currentPassword: current }),
      token: freshToken,
      locale: lang,
    });
  } catch (error) {
    console.error("change password: update failed", error.status ?? "", error.message, error.detail ?? "");
    return { error: REJECTED.includes(error.status) ? t.errors.passwordRejected : t.errors.server };
  }

  // Sign in again with the new password, so the browser keeps a token that is sure to be valid.
  try {
    const newToken = await checkPassword(email, password, lang);
    if (newToken) setCustomerCookies(await cookies(), newToken);
  } catch (error) {
    console.error("change password: sign in with the new password failed", error.status ?? "", error.message);
  }

  redirect(`/${lang}/account?saved=password`);
}

// Adds a new address, or changes one when "id" is sent. Same place fields as the checkout:
// state = district code (BD10), city = placeholder (the district is kept only in the state), country BD.
export async function saveAddressAction(_previous, formData) {
  const lang = await readLang(formData);
  const t = await getAuthTexts(lang ?? "en");
  if (!lang) return { error: t.errors.server };

  const token = await getCustomerToken();
  if (!token) redirect(`/${lang}/login`);

  const id = String(formData.get("id") ?? "").trim();
  const name = text(formData, "name");
  const phoneInput = String(formData.get("phone") ?? "").trim();
  const district = text(formData, "district");
  const address = text(formData, "address");
  const isDefault = formData.get("isDefault") === "1";
  const keep = { name, phone: phoneInput, district, address, isDefault };

  if (id && !/^\d+$/.test(id)) return { ...keep, error: t.errors.server };
  if (!name) return { ...keep, error: t.errors.name };

  const phone = normalizePhone(phoneInput);
  if (!phone) return { ...keep, error: t.errors.phone };

  const place = districtByCode(district);
  if (!place) return { ...keep, error: t.errors.district };
  if (!address) return { ...keep, error: t.errors.address };

  // The e-mail of the address is the account's real one; a made-up one is never sent.
  let email = "";
  let failure = null;
  try {
    const { profile } = await loadOwnProfile(token, lang);
    const value = String(pick(profile, "email") ?? "").trim();
    if (value && !isPlaceholderEmail(value)) email = value;
  } catch (error) {
    failure = error;
  }
  if (failure?.status === 401) expired(lang);

  const { first, last } = splitName(name);
  const body = {
    firstName: first,
    lastName: last,
    address1: address.slice(0, 250),
    city: CITY_FALLBACK,
    state: place.code,
    country: "BD",
    phone,
    defaultAddress: isDefault,
    ...(email ? { email } : {}),
  };

  failure = null;
  try {
    await customerApi(id ? `/customer-addresses/${id}` : "/customer-addresses", {
      method: id ? "PUT" : "POST",
      body,
      token,
      locale: lang,
    });
  } catch (error) {
    failure = error;
  }

  if (failure) {
    if (failure.status === 401) expired(lang);
    console.error("save address failed", failure.status ?? "", failure.message, failure.detail ?? "");
    return { ...keep, error: t.errors.addressFailed };
  }

  redirect(`/${lang}/account/addresses?done=saved`);
}

export async function deleteAddressAction(formData) {
  const lang = await readLang(formData);
  if (!lang) return;

  const token = await getCustomerToken();
  if (!token) redirect(`/${lang}/login`);

  const id = String(formData.get("id") ?? "").trim();
  let done = "failed";

  if (/^\d+$/.test(id)) {
    try {
      await customerApi(`/customer-addresses/${id}`, { method: "DELETE", token, locale: lang });
      done = "deleted";
    } catch (error) {
      if (error.status === 401) expired(lang);
      console.error("delete address failed", error.status ?? "", error.message, error.detail ?? "");
    }
  }

  redirect(`/${lang}/account/addresses?done=${done}`);
}

export async function defaultAddressAction(formData) {
  const lang = await readLang(formData);
  if (!lang) return;

  const token = await getCustomerToken();
  if (!token) redirect(`/${lang}/login`);

  const id = String(formData.get("id") ?? "").trim();
  let done = "failed";

  if (/^\d+$/.test(id)) {
    try {
      await customerApi(`/customer-addresses/${id}`, {
        method: "PUT",
        body: { defaultAddress: true },
        token,
        locale: lang,
      });
      done = "default";
    } catch (error) {
      if (error.status === 401) expired(lang);
      console.error("set default address failed", error.status ?? "", error.message, error.detail ?? "");
    }
  }

  redirect(`/${lang}/account/addresses?done=${done}`);
}
