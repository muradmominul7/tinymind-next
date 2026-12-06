import { notFound, redirect } from "next/navigation";
import ChangeEmailForm from "@/components/ChangeEmailForm";
import ChangePasswordForm from "@/components/ChangePasswordForm";
import ProfileForm from "@/components/ProfileForm";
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

const card = "rounded-2xl border border-subtle bg-white p-5 shadow-sm";
const notice = "mb-3 rounded-lg bg-green-50 px-3 py-2 text-sm text-green-800";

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

  const emailValue = pick(profile, "email");
  const email = emailValue && !isPlaceholderEmail(emailValue) ? emailValue : null;

  const initial = {
    name: profile ? profileName(profile) : "",
    phone: String(pick(profile, "phone") ?? ""),
    gender: profile ? profileGender(profile) : "",
    birthDate: profile ? profileBirthDate(profile) : "",
  };

  return (
    <>
      <h1 className="text-2xl font-bold text-heading">{account.title}</h1>

      <section className={card}>
        <h2 className="mb-3 text-lg font-semibold text-heading">{account.profile}</h2>

        {profileResult.error || !profile ? (
          <p className="text-sm text-body">{account.profileFailed}</p>
        ) : (
          <>
            {saved === "profile" && <p className={notice}>{account.profileSaved}</p>}
            <ProfileForm lang={lang} labels={account} initial={initial} maxDate={new Date().toISOString().slice(0, 10)} />
          </>
        )}
      </section>

      {profile && (
        <section className={card}>
          <h2 className="mb-3 text-lg font-semibold text-heading">{account.emailTitle}</h2>

          {emailNotice === "updated" && <p className={notice}>{account.emailUpdated}</p>}
          {email ? (
            <p className="mb-3 text-sm font-medium text-heading">{email}</p>
          ) : (
            <p className="mb-3 text-sm text-body">{account.addEmailNotice}</p>
          )}

          <ChangeEmailForm lang={lang} labels={account} common={common} hasEmail={Boolean(email)} />
        </section>
      )}

      {profile && (
        <section className={card}>
          <h2 className="mb-3 text-lg font-semibold text-heading">{account.passwordTitle}</h2>

          {saved === "password" && <p className={notice}>{account.passwordSaved}</p>}

          <ChangePasswordForm lang={lang} labels={account} common={common} />
        </section>
      )}
    </>
  );
}
