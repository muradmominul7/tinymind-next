import { ContactProduct } from "@/components/ContactWidget";
import ProductActions from "@/components/ProductActions";
import ProductGallery from "@/components/ProductGallery";
import ProductTabs from "@/components/ProductTabs";
import TrustBadges from "@/components/TrustBadges";
import { bagistoFetch } from "@/lib/bagisto";
import { getDictionary, isLocale } from "@/lib/i18n";
import {
  decodeSlug,
  formatPrice,
  isOnSale,
  parseProductId,
  productImages,
  stripHtml,
} from "@/lib/product";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

// Styles for HTML written in the admin (descriptions): lists, headings, links.
const richText =
  "leading-7 text-body [&_a]:text-brand-alt [&_a]:underline [&_h2]:mb-2 [&_h2]:mt-5 [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-heading [&_h3]:mb-2 [&_h3]:mt-4 [&_h3]:font-bold [&_h3]:text-heading [&_img]:h-auto [&_img]:max-w-full [&_ol]:mb-3 [&_ol]:list-decimal [&_ol]:pl-6 [&_p]:mb-3 [&_ul]:mb-3 [&_ul]:list-disc [&_ul]:pl-6";

// Fetch by id (this API cannot filter by url_key). Same call in metadata and page is de-duplicated by Next.js.
async function getProduct(id, lang) {
  try {
    const product = await bagistoFetch(`/products/${id}`, { locale: lang });
    return product && product.status !== false ? product : null;
  } catch (error) {
    if (error.status === 404) return null;
    throw error;
  }
}

function asList(json) {
  return Array.isArray(json) ? json : json?.member || [];
}

// "Additional Information": the attributes Bagisto shows on the product page (tinymind-headless endpoint).
// "Additional Information" list and the trust strip texts (tinymind-headless endpoint).
async function getProductExtras(id, lang) {
  try {
    const res = await fetch(
      `${process.env.BAGISTO_URL}/api/tinymind/product-attributes/${id}?lang=${lang}`,
      { next: { revalidate: 60 } },
    );
    if (!res.ok) return { attributes: [], trust: null };
    const json = await res.json();
    return {
      attributes: Array.isArray(json.attributes) ? json.attributes : [],
      trust: json.trust ?? null,
    };
  } catch (error) {
    console.error("product attributes failed", error.message);
    return { attributes: [], trust: null };
  }
}

async function getReviews(id, lang) {
  try {
    return asList(
      await bagistoFetch(`/products/${id}/reviews`, { locale: lang }),
    );
  } catch (error) {
    console.error("product reviews failed", error.status ?? "", error.message);
    return [];
  }
}

const tabText = {
  bn: {
    additional: "অতিরিক্ত তথ্য",
    reviews: "রিভিউ",
    noAdditional: "কোনো অতিরিক্ত তথ্য নেই।",
    noReviews: "কোনো রিভিউ পাওয়া যায়নি, এই পণ্যের প্রথম রিভিউ আপনি দিন",
  },
  en: {
    additional: "Additional Information",
    reviews: "Reviews",
    noAdditional: "No additional information.",
    noReviews: "No Review found, Be the first to review this product",
  },
};

export async function generateMetadata({ params }) {
  const { lang, slug } = await params;
  if (!(await isLocale(lang))) return {};
  const id = parseProductId(slug);
  if (!id) return {};

  const product = await getProduct(id, lang);
  if (!product) return {};

  const description = stripHtml(
    product.shortDescription || product.description,
  ).slice(0, 160);
  const image = productImages(product)[0];

  return {
    title: product.name,
    description,
    openGraph: {
      title: product.name,
      description,
      type: "website",
      ...(image ? { images: [image] } : {}),
    },
  };
}

export default async function ProductPage({ params }) {
  const { lang, slug } = await params;
  if (!(await isLocale(lang))) notFound();

  const id = parseProductId(slug);
  if (!id) notFound();

  const [t, product] = await Promise.all([
    getDictionary(lang),
    getProduct(id, lang),
  ]);
  if (!product) notFound();

  // One canonical URL per product and language.
  const canonical = `${product.id}-${product.urlKey}`;
  if (decodeSlug(slug) !== canonical) {
    redirect(`/${lang}/product/${encodeURIComponent(canonical)}`);
  }

  const [{ attributes, trust }, reviews] = await Promise.all([
    getProductExtras(id, lang),
    getReviews(id, lang),
  ]);

  const tx = tabText[lang] ?? tabText.en;

  const tabs = [
    ...(product.description
      ? [
          {
            id: "description",
            label: t.product.description,
            content: (
              <div
                className={richText}
                dangerouslySetInnerHTML={{ __html: product.description }}
              />
            ),
          },
        ]
      : []),
    {
      id: "additional",
      label: t.product.additionalInformation ?? tx.additional,
      content: attributes.length ? (
        <dl className="grid max-w-xl grid-cols-[auto_1fr] gap-x-8 gap-y-3">
          {attributes.map((a) => (
            <div key={a.code} className="contents">
              <dt className="font-medium text-heading">{a.label}</dt>
              <dd>{a.value}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <p>{tx.noAdditional}</p>
      ),
    },
    {
      id: "reviews",
      label: t.product.reviews ?? tx.reviews,
      content: reviews.length ? (
        <ul className="space-y-6">
          {reviews.map((r, i) => (
            <li key={r.id ?? i} className="border-b border-subtle pb-6">
              <p className="font-semibold text-heading">
                {r.name}
                {Number(r.rating) > 0 && (
                  <span
                    className="ml-3 text-yellow-500"
                    aria-label={`${r.rating} / 5`}
                  >
                    {"★".repeat(Math.min(5, Math.round(Number(r.rating))))}
                  </span>
                )}
              </p>
              {r.title && <p className="mt-1 font-medium">{r.title}</p>}
              {r.comment && <p className="mt-1">{r.comment}</p>}
            </li>
          ))}
        </ul>
      ) : (
        <p className="py-10 text-center text-lg">{tx.noReviews}</p>
      ),
    },
  ];

  const images = productImages(product);
  const onSale = isOnSale(product);
  const price = onSale ? product.specialPrice : product.price;
  const inStock = product.isSaleable !== false;

  const labels = {
    quantity: t.product.quantity,
    decrease: t.product.decrease,
    increase: t.product.increase,
    addToCart: t.product.addToCart,
    buyNow: t.product.buyNow,
    added: t.product.added,
    error: t.product.error,
    wishlist: t.card.wishlist,
  };

  // Products with options (configurable, bundle...) need their option picker first; only simple ones can be bought here.
  const purchasable =
    inStock &&
    (!product.type || product.type === "simple" || product.type === "virtual");

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    sku: product.sku,
    image: images,
    description: stripHtml(
      product.shortDescription || product.description,
    ).slice(0, 500),
    offers: {
      "@type": "Offer",
      priceCurrency: "BDT",
      price: Number(price),
      availability: inStock
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
    },
  };

  return (
    <div>
      <nav
        aria-label="breadcrumb"
        className="mb-6 flex items-center gap-2 text-sm"
      >
        <Link
          href={`/${lang}`}
          className="font-medium text-heading hover:text-brand-alt"
        >
          {t.product.home}
        </Link>
        <span aria-hidden="true">›</span>
        <span className="line-clamp-1">{product.name}</span>
      </nav>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <ContactProduct name={product.name} />
        <ProductGallery images={images} name={product.name} />

        <div>
          <h1 className="text-2xl font-bold text-heading md:text-3xl">
            {product.name}
          </h1>

          {product.shortDescription && (
            <div
              className={`mt-4 ${richText}`}
              dangerouslySetInnerHTML={{ __html: product.shortDescription }}
            />
          )}

          <TrustBadges trust={trust} lang={lang} />

          <p className="mt-5 flex items-baseline gap-3">
            {onSale && (
              <span className="text-lg line-through">
                {formatPrice(product.price, lang)}
              </span>
            )}
            <span className="text-3xl font-bold text-brand">
              {formatPrice(price, lang)}
            </span>
          </p>

          <p
            className={`mt-2 text-sm font-semibold ${inStock ? "text-brand-alt" : "text-red-600"}`}
          >
            {inStock ? t.product.inStock : t.product.outOfStock}
          </p>

          <ProductActions
            productId={product.id}
            lang={lang}
            labels={labels}
            disabled={!purchasable}
          />
        </div>
      </div>

      <ProductTabs tabs={tabs} />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
    </div>
  );
}
