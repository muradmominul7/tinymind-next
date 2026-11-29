import Link from "next/link";

// The strip above the price: delivery, return and (only when the product has one) warranty.
// The texts come from Bagisto's language files through the tinymind product-attributes endpoint.
export default function TrustBadges({ trust, lang }) {
  if (!trust) return null;

  const items = [
    {
      key: "delivery",
      icon: "🚚",
      text: trust.delivery,
      href: `/${lang}/shipping-policy`,
    },
    {
      key: "return",
      icon: "🔄",
      text: trust.return,
      href: `/${lang}/return-policy`,
    },
    {
      key: "warranty",
      icon: "🛡️",
      text: trust.warranty,
      href: `/${lang}/warranty-policy`,
    },
  ].filter((item) => item.text);

  if (items.length === 0) return null;

  return (
    <div className="my-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-body">
      {items.map((item) => (
        <Link
          key={item.key}
          href={item.href}
          className="inline-flex items-center gap-2 hover:text-heading hover:underline"
        >
          <span aria-hidden="true">{item.icon}</span>
          <span>{item.text}</span>
        </Link>
      ))}
    </div>
  );
}
