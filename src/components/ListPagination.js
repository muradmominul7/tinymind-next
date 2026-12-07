import Link from "next/link";
import { listHref } from "@/lib/account-lists";

// Previous, page numbers and next, as links that keep the search, the status and the page size.
export default function ListPagination({ base, params, page, lastPage, labels }) {
  if (lastPage <= 1) return null;

  // At most five numbers around the open page, with the first and last page at the ends.
  const numbers = [];
  for (let n = Math.max(1, page - 2); n <= Math.min(lastPage, page + 2); n += 1) numbers.push(n);
  if (numbers[0] > 1) numbers.unshift(1);
  if (numbers[numbers.length - 1] < lastPage) numbers.push(lastPage);

  const href = (n) => listHref(base, { ...params, page: n });
  const box = "rounded-lg border px-3 py-2 text-sm";

  return (
    <nav aria-label="pagination" className="mt-4 flex flex-wrap items-center justify-center gap-2">
      {page > 1 && (
        <Link href={href(page - 1)} className={`${box} border-subtle text-heading hover:bg-secondary`}>
          {labels.prevPage}
        </Link>
      )}

      {numbers.map((n, index) => (
        <span key={n} className="flex items-center gap-2">
          {index > 0 && n - numbers[index - 1] > 1 && <span className="text-body">…</span>}
          {n === page ? (
            <span aria-current="page" className={`${box} border-brand bg-brand font-semibold text-white`}>
              {n}
            </span>
          ) : (
            <Link href={href(n)} className={`${box} border-subtle text-heading hover:bg-secondary`}>
              {n}
            </Link>
          )}
        </span>
      ))}

      {page < lastPage && (
        <Link href={href(page + 1)} className={`${box} border-subtle text-heading hover:bg-secondary`}>
          {labels.nextPage}
        </Link>
      )}
    </nav>
  );
}
