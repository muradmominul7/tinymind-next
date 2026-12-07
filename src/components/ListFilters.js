import Link from "next/link";
import { PER_PAGE_CHOICES } from "@/lib/account-lists";

const control = "rounded-lg border border-subtle bg-white px-3 py-2.5 text-sm text-heading outline-none focus:border-brand";

// The search box, the status filter and the page size of a list. A plain form (GET), so no script is needed:
// the filter button sends it. "Clear" shows when something is chosen.
// statusOptions: [{ value, label }]
export default function ListFilters({ action, labels, q, status, perPage, statusOptions, total }) {
  const active = Boolean(q || status);

  return (
    <form method="get" action={action} className="mb-4 flex flex-wrap items-center gap-3">
      <input
        type="search"
        name="q"
        defaultValue={q}
        maxLength={100}
        placeholder={labels.searchPlaceholder}
        aria-label={labels.searchPlaceholder}
        className={`${control} min-w-0 flex-1 basis-56`}
      />

      <select name="status" defaultValue={status} aria-label={labels.statusLabel} className={control}>
        <option value="">{labels.allStatuses}</option>
        {statusOptions.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>

      <label className="flex items-center gap-2 text-sm text-body">
        {labels.perPage}
        <select name="per_page" defaultValue={String(perPage)} className={control}>
          {PER_PAGE_CHOICES.map((choice) => (
            <option key={choice} value={choice}>
              {choice}
            </option>
          ))}
        </select>
      </label>

      <button type="submit" className={`${control} font-medium hover:bg-secondary`}>
        {labels.filter}
      </button>

      {active && (
        <Link href={action} className="text-sm font-semibold text-brand underline">
          {labels.clearFilters}
        </Link>
      )}

      <p className="w-full text-sm text-body">{labels.resultsCount.replace("{count}", String(total))}</p>
    </form>
  );
}
