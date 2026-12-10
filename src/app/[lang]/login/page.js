import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import SocialLoginButtons from "@/components/SocialLoginButtons";
import LoginForm from "@/components/LoginForm";
import { getAuthTexts } from "@/lib/auth-texts";
import { getCustomerToken } from "@/lib/customer";
import { isLocale } from "@/lib/i18n";
import { safeNext } from "@/lib/safe-next";
import { getSocialProviders } from "@/lib/social-login";

export async function generateMetadata({ params }) {
  const { lang } = await params;
  if (!(await isLocale(lang))) return {};

  return { title: (await getAuthTexts(lang)).login.title };
}

export default async function LoginPage({ params, searchParams }) {
  const { lang } = await params;
  if (!(await isLocale(lang))) notFound();

  const { registered, reset, next } = await searchParams;
  // Only the checkout may be asked for as the place to return to (see lib/safe-next.js).
  const back = safeNext(next, lang);

  // Someone who is signed in has no use for this page.
  if (await getCustomerToken()) redirect(back ?? `/${lang}/account`);

  const { login, common, social } = await getAuthTexts(lang);
  const providers = await getSocialProviders();

  return (
    <div className="mx-auto w-full max-w-md rounded-2xl border border-subtle bg-white p-6 shadow-sm">
      <h1 className="text-2xl font-bold text-heading">{login.title}</h1>
      <p className="mb-5 mt-1 text-sm text-body">{login.subtitle}</p>

      {registered && (
        <p className="mb-4 rounded-lg bg-green-50 px-3 py-2 text-sm text-green-800">{login.registered}</p>
      )}

      {reset && (
        <p className="mb-4 rounded-lg bg-green-50 px-3 py-2 text-sm text-green-800">{login.resetDone}</p>
      )}

      <LoginForm lang={lang} labels={login} common={common} next={back} />

      <SocialLoginButtons lang={lang} providers={providers} labels={social} next={back} />

      <p className="mt-5 text-center text-sm text-body">
        {login.noAccount}{" "}
        <Link href={`/${lang}/register`} className="font-semibold text-brand underline">
          {login.registerLink}
        </Link>
      </p>
    </div>
  );
}
