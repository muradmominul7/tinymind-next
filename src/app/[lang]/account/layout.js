import { notFound } from "next/navigation";
import AccountFrame from "@/components/AccountFrame";
import { isLocale } from "@/lib/i18n";

// Every account page (profile, addresses, orders) sits in the same frame. The wishlist page uses it too.
export default async function AccountLayout({ children, params }) {
  const { lang } = await params;
  if (!(await isLocale(lang))) notFound();

  return <AccountFrame lang={lang}>{children}</AccountFrame>;
}
