import { Fragment } from "react";
import Link from "next/link";

// "Home › Parent › This category". The last item is the page itself and has no link.
// Same look as the breadcrumb of the product page.
export default function Breadcrumb({ label, items }) {
  const shown = items.filter((item) => item.label);

  return (
    <nav aria-label={label} className="mb-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
      {shown.map((item, index) => {
        const last = index === shown.length - 1;

        return (
          <Fragment key={`${index}-${item.label}`}>
            {last || !item.href ? (
              <span aria-current={last ? "page" : undefined} className={last ? "line-clamp-1" : ""}>
                {item.label}
              </span>
            ) : (
              <Link href={item.href} className="font-medium text-heading hover:text-brand-alt">
                {item.label}
              </Link>
            )}
            {!last && <span aria-hidden="true">›</span>}
          </Fragment>
        );
      })}
    </nav>
  );
}
