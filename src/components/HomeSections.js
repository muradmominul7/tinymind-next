import { getLocaleSettings } from "@/lib/i18n";
import { localizeLink } from "@/lib/site-content";
import CategoryRow from "./CategoryRow";
import HeroSlider from "./HeroSlider";
import ProductRow from "./ProductRow";
import StaticSection from "./StaticSection";

// Draws the home page from the list of sections the shop owner arranged in the Bagisto admin.
// Order, on/off and content all come from the admin; a section of an unknown type is skipped.
//
// Spacing: a Static Content block brings its own margins (the old shop's blocks have margin-top: 80px and so on),
// so nothing is added around it. Banner sliders and product rows are 2rem (2.5rem on wide screens) apart from
// what comes before them (the category cards 68px, like on the old shop); a banner that comes first sits right
// under the header (the page has py-6, so -mt-6).
export default async function HomeSections({ sections, lang, t }) {
  const { locales } = await getLocaleSettings();
  const codes = locales.map((l) => l.code);

  function render(section) {
    switch (section.type) {
      case "image_carousel": {
        // Links are made storefront links here, on the server (the admin keeps "/shop" and the like).
        const slides = (section.slides ?? []).map((slide) => ({
          ...slide,
          href: slide.link ? localizeLink(slide.link, lang, codes) : null,
        }));
        if (!slides.length) return null;
        return (
          <HeroSlider
            fullWidth
            slides={slides}
            prevLabel={t.home?.prev}
            nextLabel={t.home?.next}
          />
        );
      }

      case "static_content":
        return <StaticSection section={section} lang={lang} codes={codes} />;

      case "product_carousel":
        return <ProductRow section={section} lang={lang} t={t} />;

      case "category_carousel":
        return <CategoryRow section={section} lang={lang} />;

      default:
        return null;
    }
  }

  const items = sections
    .map((section) => ({ section, node: render(section) }))
    .filter((item) => item.node);

  return (
    <div>
      {items.map(({ section, node }, index) => {
        let gap;
        if (section.type === "static_content") gap = undefined;
        else if (index === 0) gap = section.type === "image_carousel" ? "-mt-6" : undefined;
        else if (section.type === "category_carousel") gap = "mt-8 md:mt-[68px]";
        else gap = "mt-8 md:mt-10";

        return (
          <div key={section.id} className={gap}>
            {node}
          </div>
        );
      })}
    </div>
  );
}
