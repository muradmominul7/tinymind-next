import { categoryHref, getCategoryTree } from "@/lib/categories";
import MenuDrawer from "./MenuDrawer";

// Loads the categories (with their sub-categories) on the server and hands them to the menu panel.
export default async function MobileMenu({ lang, labels }) {
  let categories = [];

  try {
    categories = await getCategoryTree(lang);
  } catch (error) {
    console.error("MobileMenu: could not load categories", error);
  }

  const toItem = (c) => ({ id: c.id, name: c.name, href: categoryHref(lang, c), children: c.children.map(toItem) });
  const items = categories.map(toItem);

  return <MenuDrawer lang={lang} labels={labels} items={items} />;
}
