import Link from "next/link";

// The slim header of the checkout page: just the logo, linking to the home page.
export default function CheckoutHeader({ lang, name }) {
  return (
    <header className="border-b border-subtle bg-page">
      <div className="mx-auto flex max-w-site items-center justify-center px-4 py-3">
        <Link href={`/${lang}`} aria-label={name}>
          <img src="/logo.svg" alt={name} className="h-10 w-auto md:h-12" />
        </Link>
      </div>
    </header>
  );
}
