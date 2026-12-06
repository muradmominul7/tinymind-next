import { customerApi, firstItem, pickToken } from "@/lib/customer";
import { FIRST_NAME_FALLBACK, LAST_NAME_FALLBACK, NO_DISTRICT_STATE } from "@/lib/checkout";
import { districtByCode } from "@/lib/districts";

// Helpers of the account pages and their server actions (profile, password, addresses, orders).

// The API said no (wrong password, value already taken, ...). Anything else is shown as "try again".
export const REJECTED = [400, 401, 403, 409, 422];

// The values Bagisto accepts for the gender.
export const GENDERS = ["Male", "Female", "Other"];

// The first filled-in value of an object, for answers that use camelCase or snake_case names.
export const pick = (object, ...keys) => {
  for (const key of keys) if (object?.[key] != null && object[key] !== "") return object[key];
  return null;
};

// "12", 12 or "/api/shop/customer-addresses/12" -> "12"
export const idOf = (item) => String(item?.id ?? item?.addressId ?? "").split("/").pop();

// First and last name for showing. "-" is the made-up last name of a one-word name and is never shown.
export function fullName(first, last) {
  return [first, last]
    .map((part) => String(part ?? "").trim())
    .filter((part) => part && part !== LAST_NAME_FALLBACK)
    .join(" ");
}

export function profileName(profile) {
  return fullName(pick(profile, "firstName", "first_name"), pick(profile, "lastName", "last_name"));
}

// "male" -> "Male"; anything else -> "".
export function profileGender(profile) {
  const value = String(pick(profile, "gender") ?? "").trim().toLowerCase();
  return GENDERS.find((gender) => gender.toLowerCase() === value) ?? "";
}

// "1990-05-17T00:00:00+06:00" -> "1990-05-17"; anything else -> "".
export function profileBirthDate(profile) {
  const value = String(pick(profile, "dateOfBirth", "date_of_birth") ?? "").slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : "";
}

// The made-up parts of an address ("-", "N/A") are not a real place: they become "".
export function cleanPlace(value) {
  const text = String(value ?? "").trim();
  return ["", "-", NO_DISTRICT_STATE].includes(text) ? "" : text;
}

// The name of the district: the state of an address is the district code (BD10), the city is its English name.
export function districtName(state, city) {
  return districtByCode(String(state ?? ""))?.en ?? (cleanPlace(city) || cleanPlace(state));
}

// The street lines of an address as one line.
export function addressLine(...values) {
  const text = values.find((value) => cleanPlace(value));
  return String(text ?? "")
    .split(/\r?\n/)
    .map((line) => cleanPlace(line))
    .filter(Boolean)
    .join(", ");
}

// A name on an order. The checkout's made-up name ("Customer" + "-") is not shown.
export function orderPersonName(first, last) {
  if (String(first ?? "").trim() === FIRST_NAME_FALLBACK && String(last ?? "").trim() === LAST_NAME_FALLBACK) return "";
  return fullName(first, last);
}

// One call for a page. A failure is returned, not thrown, so the page can still be drawn.
export async function loadApi(path, token, lang) {
  try {
    return { data: await customerApi(path, { token, locale: lang }) };
  } catch (error) {
    console.error(`account: ${path} failed`, error.status ?? "", error.message, error.detail ?? "");
    return { error };
  }
}

// The signed-in customer's profile and the id the update call needs. Throws when the API fails.
export async function loadOwnProfile(token, lang) {
  const profile = firstItem(await customerApi("/customer-profile", { token, locale: lang }));
  const id = String(profile?.id ?? "").split("/").pop();

  if (!profile || !id) throw new Error("the profile has no id");

  return { profile, id };
}

// Signs in with an email and a password. Returns the token, or null when the API refuses the password.
// Throws for real failures (server down, unexpected answer).
export async function checkPassword(email, password, lang) {
  try {
    const answer = await customerApi("/customer/login", { method: "POST", body: { email, password }, locale: lang });

    if (answer?.success === false) return null;

    const token = pickToken(answer);
    if (!token) throw new Error("no token");

    return token;
  } catch (error) {
    if (REJECTED.includes(error.status)) return null;
    throw error;
  }
}

// The profile update replaces the profile, so the fields that stay the same are sent as they are now.
export function profileBody(profile, changes = {}) {
  const body = {};

  const first = pick(profile, "firstName", "first_name");
  const last = pick(profile, "lastName", "last_name");
  const phone = pick(profile, "phone");
  const gender = profileGender(profile);
  const birthDate = profileBirthDate(profile);

  if (first) body.firstName = first;
  if (last) body.lastName = last;
  if (phone) body.phone = phone;
  if (gender) body.gender = gender;
  if (birthDate) body.dateOfBirth = birthDate;
  if (profile?.subscribedToNewsLetter != null) body.subscribedToNewsLetter = profile.subscribedToNewsLetter;

  return { ...body, ...changes };
}
