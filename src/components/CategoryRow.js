import ScrollRow from "@/components/ScrollRow";
import { categoryHref, getTopCategories } from "@/lib/categories";
import Link from "next/link";
import Photo from "@/components/Photo";

// Tinted background of each card; the three colors repeat, as on the old shop.
const TINTS = ["bg-[#e2f3f3]", "bg-[#fff3ce]", "bg-[#e3eaf1]"];

// A row of category cards (admin: Category Carousel). Which categories, how many and in which order come from
// the admin; the icon is the category's logo (Catalog > Categories). A card links exactly like the header
// menu does (categoryHref). Wide screens: the cards spread over the content width. Phones: three cards
// across, swipe sideways or use the arrows for the rest.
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
    return {
      id: item.id,
      name: category.name || item.name,
      image: item.image,
      href,
    };
  });

  if (!items.length) return null;

  return (
    <section className="px-1.5">
      {section.title && (
        <h2 className="mb-4 text-xl font-bold text-heading md:text-2xl">
          {section.title}
        </h2>
      )}

      <ScrollRow cards>
        {items.map((item, index) => {
          const card = (
            <>
              <span className="mt-2 flex aspect-square w-[82%] items-center justify-center overflow-hidden rounded-full bg-[#f8fcfc] md:mt-3 md:h-[120px] md:w-[120px]">
                {item.image && (
                  <Photo
                    src={item.image}
                    alt=""
                    width={240}
                    height={240}
                    sizes="120px"
                    draggable={false}
                    className="h-full w-full object-cover"
                  />
                )}
              </span>
              <span className="mt-2 line-clamp-2 min-h-[52px] px-1.5 pb-3 text-center text-sm font-medium leading-5 text-heading md:mt-2 md:min-h-[20px] md:px-2 md:pb-4 md:text-base">
                {item.name}
              </span>
            </>
          );
          const className = `flex w-full flex-col items-center rounded-2xl md:w-[140px] ${
            TINTS[index % TINTS.length]
          }`;

          return (
            <div key={item.id} className="flex">
              {item.href ? (
                <Link
                  href={item.href}
                  className={`${className} transition-transform hover:-translate-y-0.5`}
                >
                  {card}
                </Link>
              ) : (
                <div className={className}>{card}</div>
              )}
            </div>
          );
        })}
      </ScrollRow>
    </section>
  );
}
