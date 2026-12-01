import { notFound } from "next/navigation";
import LandingThankYou from "@/components/landing/LandingThankYou";
import { getDictionary, isLocale } from "@/lib/i18n";
import { getLandingThankYou } from "@/lib/landing";
import { getPage } from "@/lib/pages";

export async function generateMetadata({ params }) {
  const { lang, slug } = await params;

  // /{landing-slug}/thank-you: the page after a landing page order
  if (!(await isLocale(lang))) {
    return slug === "thank-you" ? { title: "Thank you", robots: { index: false } } : {};
  }

  const page = await getPage(slug, lang);
  if (!page) return {};

  const t = await getDictionary(lang);

  return {
    title: page.metaTitle || `${page.title} | ${t.site.name}`,
    description: page.metaDescription || undefined,
  };
}

// CMS pages (terms-conditions, privacy-policy, policies, ...) at /{lang}/{url_key}.
// The text is managed in the Bagisto admin panel. Routes of the app itself (cart, checkout, contact, ...)
// have their own folders and win over this one.
export default async function CmsPage({ params, searchParams }) {
  const { lang, slug } = await params;

  if (!(await isLocale(lang))) {
    // /{landing-slug}/thank-you?order=...&token=... (here "lang" is the landing page's slug)
    if (slug !== "thank-you") notFound();

    const { order, token } = await searchParams;
    const data = await getLandingThankYou(lang, order, token);
    if (!data) notFound();

    return <LandingThankYou data={data} />;
  }

  const page = await getPage(slug, lang);
  if (!page) notFound();

  return <article dangerouslySetInnerHTML={{ __html: page.html }} />;
}
