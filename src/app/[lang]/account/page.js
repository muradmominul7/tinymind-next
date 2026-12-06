import { notFound, redirect } from "next/navigation";
import AccountPageHeader from "@/components/AccountPageHeader";
import ProfilePanel from "@/components/ProfilePanel";
import { loadApi, pick, profileBirthDate, profileGender, profileName } from "@/lib/account";
import { getAuthTexts } from "@/lib/auth-texts";
import { isPlaceholderEmail } from "@/lib/checkout";
import { firstItem, getCustomerToken } from "@/lib/customer";
import { isLocale } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }) {
  const { lang } = await params;
  if (!(await isLocale(lang))) return {};

  return { title: (await getAuthTexts(lang)).account.title };
}

export default async function AccountPage({ params, searchParams }) {
  const { lang } = await params;
  const { email: emailNotice, saved } = await searchParams;
  if (!(await isLocale(lang))) notFound();

  const token = await getCustomerToken();
  if (!token) redirect(`/${lang}/login`);

  const profileResult = await loadApi("/customer-profile", token, lang);

  // Bagisto no longer accepts this token: clear the cookies and sign in again.
  if (profileResult.error?.status === 401) redirect(`/api/auth/reset?lang=${lang}`);

  const { account, common } = await getAuthTexts(lang);
  const profile = profileResult.error ? null : firstItem(profileResult.data);

  if (!profile) {
    return (
      <>
        <AccountPageHeader title={account.profile} />
        <p className="text-sm text-body">{account.profileFailed}</p>
      </>
    );
  }

  // A made-up e-mail (<number>@nomail.com) is never shown.
  const emailValue = String(pick(profile, "email") ?? "").trim();

  const initial = {
    name: profileName(profile),
    phone: String(pick(profile, "phone") ?? ""),
    gender: profileGender(profile),
    birthDate: profileBirthDate(profile),
    email: emailValue && !isPlaceholderEmail(emailValue) ? emailValue : "",
  };

  const notice = saved === "profile" || saved === "password" ? saved : emailNotice === "updated" ? "email" : null;

  return (
    <ProfilePanel
      lang={lang}
      labels={account}
      common={common}
      initial={initial}
      maxDate={new Date().toISOString().slice(0, 10)}
      notice={notice}
    />
  );
}
