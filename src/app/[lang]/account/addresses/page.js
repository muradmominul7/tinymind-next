import { notFound, redirect } from "next/navigation";
import AddressBook from "@/components/AddressBook";
import { addressLine, districtName, fullName, idOf, loadApi, pick } from "@/lib/account";
import { getAccountMenuTexts, getAuthTexts } from "@/lib/auth-texts";
import { getCustomerToken, listItems } from "@/lib/customer";
import { districtByCode, districtOptions } from "@/lib/districts";
import { isLocale } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }) {
  const { lang } = await params;
  if (!(await isLocale(lang))) return {};

  return { title: (await getAccountMenuTexts(lang)).addresses };
}

export default async function AddressesPage({ params, searchParams }) {
  const { lang } = await params;
  const { done } = await searchParams;
  if (!(await isLocale(lang))) notFound();

  const token = await getCustomerToken();
  if (!token) redirect(`/${lang}/login`);

  const result = await loadApi("/customer-addresses", token, lang);
  if (result.error?.status === 401) redirect(`/api/auth/reset?lang=${lang}`);

  const { account } = await getAuthTexts(lang);
  const menu = await getAccountMenuTexts(lang);

  // Only the customer's own saved addresses; the default one first, then the newest.
  const addresses = result.error
    ? null
    : listItems(result.data)
        .filter((item) => {
          const type = pick(item, "addressType", "address_type");
          return !type || type === "customer";
        })
        .map((item) => {
          const state = String(pick(item, "state") ?? "");

          return {
            id: idOf(item),
            name: fullName(pick(item, "firstName", "first_name"), pick(item, "lastName", "last_name")),
            phone: String(pick(item, "phone") ?? ""),
            district: districtByCode(state) ? state : "",
            districtName: districtName(state, pick(item, "city")),
            address: addressLine(pick(item, "address1"), pick(item, "address")),
            isDefault: Boolean(pick(item, "defaultAddress", "default_address")),
          };
        })
        .filter((item) => item.id)
        .sort((a, b) => Number(b.isDefault) - Number(a.isDefault) || Number(b.id) - Number(a.id));

  return (
    <>
      <h1 className="text-2xl font-bold text-heading">{menu.addresses}</h1>

      <section className="rounded-2xl border border-subtle bg-white p-5 shadow-sm">
        {addresses === null ? (
          <p className="text-sm text-body">{account.addressesFailed}</p>
        ) : (
          // A new key on every visit, so a form that was open is closed again after saving.
          <AddressBook
            key={Date.now()}
            lang={lang}
            labels={account}
            districts={districtOptions()}
            addresses={addresses}
            notice={["saved", "deleted", "default", "failed"].includes(done) ? done : null}
          />
        )}
      </section>
    </>
  );
}
