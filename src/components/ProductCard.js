import Link from "next/link";
import { formatPrice, isOnSale, productHref } from "@/lib/product";
import AddToCartButton from "./AddToCartButton";
import WishlistHeart from "./WishlistHeart";
import Photo from "@/components/Photo";

const buttonClass =
  "block w-full rounded-lg bg-brand py-2.5 text-center font-semibold text-white hover:bg-brand-alt disabled:opacity-60";

// variant "grid" (default): image on top. variant "list": image on the left, details on the right.
export default function ProductCard({ product: p, lang, t, variant = "grid" }) {
  const onSale = isOnSale(p);
  const list = variant === "list";
  const soldOut = p.isSaleable === false;
  const href = productHref(lang, p);
  // Only simple products can be added straight from the card; others need their options chosen first.
  const simple = !p.type || p.type === "simple" || p.type === "virtual";

  const price = (
    <p className="flex items-baseline gap-2">
      {onSale ? (
        <>
          <span className="text-sm line-through">{formatPrice(p.price, lang)}</span>
          <span className="text-lg font-bold text-brand">{formatPrice(p.specialPrice, lang)}</span>
        </>
      ) : (
        <span className="text-lg font-bold text-brand">{formatPrice(p.price, lang)}</span>
      )}
    </p>
  );

  const action = soldOut ? (
    <button
      type="button"
      disabled
      className="block w-full cursor-not-allowed rounded-lg border border-subtle bg-secondary py-2.5 text-center font-semibold text-red-700"
    >
      {t.product.outOfStock}
    </button>
  ) : simple ? (
    <AddToCartButton
      productId={p.id}
      lang={lang}
      label={t.card.addToCart}
      doneLabel={t.cart.added}
      errorLabel={t.cart.error}
      track={{ sku: p.sku ?? String(p.id), name: p.name, price: onSale ? p.specialPrice : p.price }}
      className={buttonClass}
    />
  ) : (
    <Link href={href} className={buttonClass}>
      {t.card.viewOptions}
    </Link>
  );

  // "Out of stock" takes the place of the offer badge.
  const badge = (soldOut || onSale) && (
    <span
      className={`absolute left-2 top-2 rounded-full px-2.5 py-0.5 text-xs font-bold ${
        soldOut ? "bg-red-700 text-white" : "bg-accent text-heading"
      }`}
    >
      {soldOut ? t.product.outOfStock : t.card.offer}
    </span>
  );

  const heart = (
    <WishlistHeart
      productId={p.id}
      lang={lang}
      label={t.card.wishlist}
      track={{ sku: p.sku ?? String(p.id), name: p.name, price: onSale ? p.specialPrice : p.price }}
    />
  );

  if (list) {
    return (
      <li className="group relative flex overflow-hidden rounded-xl border border-subtle bg-page">
        <Link href={href} className="block w-40 shrink-0 overflow-hidden sm:w-60">
          <Photo
            src={p.baseImageUrl}
            alt={p.name}
            width={480}
            height={480}
            sizes="(min-width: 640px) 240px, 160px"
            className="aspect-square h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        </Link>
        <div className="flex min-w-0 flex-1 flex-col gap-2 p-4">
          <Link href={href} className="line-clamp-2 text-lg font-medium text-heading hover:text-brand-alt">
            {p.name}
          </Link>
          {price}
          <div className="mt-auto max-w-xs">{action}</div>
        </div>
        {badge}
        {heart}
      </li>
    );
  }

  return (
    <li className="group relative flex flex-col overflow-hidden rounded-xl border border-subtle bg-page">
      <Link href={href} className="flex flex-1 flex-col">
        <div className="overflow-hidden">
          <Photo
            src={p.baseImageUrl}
            alt={p.name}
            width={600}
            height={600}
            sizes="(min-width: 1280px) 25vw, (min-width: 768px) 33vw, 50vw"
            className="aspect-square w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        </div>
        <div className="flex flex-1 flex-col px-3 pt-3">
          <p className="line-clamp-2 font-medium text-heading">{p.name}</p>
          <div className="mt-auto pt-3">{price}</div>
        </div>
      </Link>
      {badge}
      {heart}
      <div className="p-3">{action}</div>
    </li>
  );
}
