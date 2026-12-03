import HomeSections from "@/components/HomeSections";
import ProductCard from "@/components/ProductCard";
import { bagistoList } from "@/lib/bagisto";
import { getHomeSections } from "@/lib/home";
import LandingView from "@/components/landing/LandingView";
import { getDictionary, isLocale } from "@/lib/i18n";
import { getLandingPage } from "@/lib/landing";
import { sameRouteAlternates } from "@/lib/seo";
import { notFound } from "next/navigation";

// /{slug} (not a language) is a landing page, see the first branch of layout.js.
export async function generateMetadata({ params }) {
  const { lang } = await params;
  if (await isLocale(lang)) return { alternates: await sameRouteAlternates(lang) };

  const page = await getLandingPage(lang);
  if (!page) return {};

  return {
    title: page.meta_title || page.title,
    description: page.meta_description || undefined,
    openGraph: page.og_image ? { images: [page.og_image] } : undefined,
  };
}

export default async function Home({ params }) {
  const { lang } = await params;

  if (!(await isLocale(lang))) {
    const landing = await getLandingPage(lang);
    if (!landing) notFound();

    return <LandingView page={landing} />;
  }

  const t = await getDictionary(lang);

  // The home page the shop owner built in the Bagisto admin (Appearance).
  const sections = await getHomeSections(lang);

  if (sections.length) {
    return (
      <>
        <h1 className="sr-only">{t.home.title}</h1>
        <HomeSections sections={sections} lang={lang} t={t} />
      </>
    );
  }

  // Nothing published in the admin yet (or the backend is unreachable): the plain product grid as before.
  const { items } = await bagistoList("/products?per_page=12", {
    locale: lang,
  });

  return (
    <section>
      <h1 className="mb-6 text-2xl font-bold text-heading md:text-3xl">
        {t.home.title}
      </h1>

      {items.length ? (
        <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
          {items.map((p) => (
            <ProductCard key={p.id} product={p} lang={lang} t={t} />
          ))}
        </ul>
      ) : (
        <p>{t.home.empty}</p>
      )}
    </section>
  );
}
