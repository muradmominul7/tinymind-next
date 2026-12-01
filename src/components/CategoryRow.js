import { categoryHref, getTopCategories } from "@/lib/categories";
import Link from "next/link";

// Tinted background of each card; the three colors repeat, as on the old shop.
const TINTS = ["bg-[#e2f3f3]", "bg-[#fff3ce]", "bg-[#e3eaf1]"];

// A row of category cards (admin: Category Carousel). Which categories, how many and in which order come from
// the admin; the icon is the category's logo (Catalog > Categories). A card links exactly like the header
// menu does (categoryHref). Wide screens: the cards spread over the content width. Phones: swipe sideways.
export default async function CategoryRow({ section, lang }) {
  let top = [];
  try {
    top = await getTopCategories(lang);
  } catch (error) {
    console.error("CategoryRow: could not load the top categories", error);
  }
  // The header menu's own category objects, so the link is made the same way as there.
  const byId = new Map(top.map((category) => [Number(category.id), category]));

  const items = (section.items ?? []).map((item) => {
    const category = byId.get(Number(item.id)) ?? item;
    let href = null;
    try {
      href = categoryHref(lang, category);
    } catch (error) {
      console.error("CategoryRow: no link for category", item.id, error);
    }
    return { id: item.id, name: category.name || item.name, image: item.image, href };
  });

  if (!items.length) return null;

  return (
    <section>
      {section.title && (
        <h2 className="mb-4 text-xl font-bold text-heading md:text-2xl">{section.title}</h2>
      )}

      <ul className="flex snap-x gap-4 overflow-x-auto px-1.5 pb-2 [scrollbar-width:none] md:justify-between md:gap-0 [&::-webkit-scrollbar]:hidden">
        {items.map((item, index) => {
          const card = (
            <>
              <span className="mt-[7px] flex h-[134px] w-[134px] items-center justify-center overflow-hidden rounded-full bg-[#f8fcfc]">
                {item.image && (
                  <img
                    src={item.image}
                    alt=""
                    loading="lazy"
                    draggable={false}
                    className="h-full w-full object-cover"
                  />
                )}
              </span>
              <span className="mt-2.5 px-2 text-center text-base font-medium leading-5 text-heading">
                {item.name}
              </span>
            </>
          );
          const className = `flex h-[208px] w-[148px] shrink-0 snap-start flex-col items-center rounded-2xl ${
            TINTS[index % TINTS.length]
          }`;

          return (
            <li key={item.id} className="shrink-0">
              {item.href ? (
                <Link href={item.href} className={`${className} transition-transform hover:-translate-y-0.5`}>
                  {card}
                </Link>
              ) : (
                <div className={className}>{card}</div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
