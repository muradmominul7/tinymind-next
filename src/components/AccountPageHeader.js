// The title of an account page with, if there is one, its main button on the right.
export default function AccountPageHeader({ title, children }) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-2xl font-semibold text-heading">{title}</h1>
      {children}
    </div>
  );
}
