// The page after a landing page order (old Blade page: thank-you.blade.php).
// Every text comes from the backend in the language chosen on the landing page (data.texts).
// WhatsApp number and support e-mail come from .env.local (CONTACT_WHATSAPP_NUMBER, CONTACT_EMAIL).
// No purchase event is sent from here: it is sent by the server after the order is confirmed.

import { districtByCode } from "@/lib/districts";

const taka = (n) =>
  "৳" + Number(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const digits = (value) => String(value || "").replace(/[^\d]/g, "");

// The order stores the district as a code (BD12) and "-" / "N/A" when the customer left a field empty.
const EMPTY = new Set(["", "-", "N/A"]);
const clean = (value) => (EMPTY.has(String(value ?? "").trim()) ? "" : String(value).trim());
const districtName = (state) => districtByCode(String(state ?? "").trim())?.en ?? clean(state);

function formatDate(iso, locale) {
  if (!iso) return "";

  try {
    return new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric" }).format(new Date(iso));
  } catch {
    return new Date(iso).toDateString();
  }
}

// Alone on its page (landing page) the thank-you page sets the page background; inside the site layout it must not.
const pageCss = `body{font-family:var(--font-inter),var(--font-hind),ui-sans-serif,system-ui,sans-serif;}h1,h2,h3,h4{font-family:var(--font-baloo),var(--font-hind),ui-sans-serif,system-ui,sans-serif;}body{background:var(--color-bg-secondary,#F5F7F8);color:var(--color-text,#5B6B7D);}
`;

const css = `
.ty-card{background:var(--color-bg,#FFFFFF);border:1px solid var(--color-border,#E5E9EC);}
.ty-thead{background:var(--color-bg-secondary,#F5F7F8);border-bottom:1px solid var(--color-border,#E5E9EC);}
.ty-row{border-bottom:1px solid var(--color-border,#E5E9EC);}
.ty-info{background:rgba(1,143,149,.08);border:1px solid rgba(1,143,149,.3);color:var(--color-heading,#05345C);}
.ty-check{background:rgba(1,143,149,.12);color:var(--color-brand-alt,#018F95);}
.ty-strong{color:var(--color-heading,#05345C);}
@media print{.no-print{display:none !important;}}
`;

// embedded = shown inside the normal site layout (header and footer around it): no logo, no page background.
export default function LandingThankYou({ data, embedded = false }) {
  const t = data.texts;
  const lang = data.locale;
  const whatsapp = digits(process.env.CONTACT_WHATSAPP_NUMBER);
  const supportEmail = (process.env.CONTACT_EMAIL || "").trim();
  const brand = { color: "var(--color-brand, #07335A)" };
  const onBrand = { background: "var(--color-brand, #07335A)", color: "var(--color-on-brand, #FFFFFF)" };

  return (
    <div className={`mx-auto max-w-2xl px-4 ${embedded ? "py-6" : "py-10"}`}>
      <style dangerouslySetInnerHTML={{ __html: embedded ? css : pageCss + css }} />

      <div className="mb-8 text-center">
        {!embedded && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src="/logo.svg" alt="TinyMind" className="mx-auto mb-6 h-10" />
        )}

        <div className="ty-check mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full">
          <span className="text-2xl">✓</span>
        </div>
        <h1 className="mb-1 text-2xl font-bold" style={brand}>
          {String(data.customer_name ?? "").trim()
            ? t.heading.replace(":name", String(data.customer_name).trim())
            : t.heading.replace(/,?\s*:name/, "")}
        </h1>
        <p className="text-sm">{t.received}</p>
      </div>

      <div className="ty-card mb-6 grid grid-cols-2 gap-4 rounded-lg p-4 text-sm md:grid-cols-4">
        <div>
          <div className="mb-1 text-xs uppercase">{t["order-number"]}</div>
          <div className="ty-strong font-semibold">{data.order_number}</div>
        </div>
        <div>
          <div className="mb-1 text-xs uppercase">{t.date}</div>
          <div className="ty-strong font-semibold">{formatDate(data.date, lang)}</div>
        </div>
        <div>
          <div className="mb-1 text-xs uppercase">{t.total}</div>
          <div className="ty-strong font-semibold">{taka(data.grand_total)}</div>
        </div>
        <div>
          <div className="mb-1 text-xs uppercase">{t["payment-method"]}</div>
          <div className="ty-strong font-semibold">{data.cod_title}</div>
        </div>
      </div>

      <h2 className="mb-3 text-lg font-bold" style={brand}>
        {t["order-details"]}
      </h2>

      <div className="ty-card mb-6 overflow-hidden rounded-lg">
        <table className="w-full text-sm">
          <thead className="ty-thead">
            <tr>
              <th className="p-3 text-left">{t.product}</th>
              <th className="p-3 text-right">{t.price}</th>
            </tr>
          </thead>
          <tbody>
            {data.items.map((item, index) => (
              <tr key={index} className="ty-row">
                <td className="p-3">
                  {item.name} <span>x {item.qty}</span>
                </td>
                <td className="p-3 text-right">{taka(item.total)}</td>
              </tr>
            ))}
            <tr className="ty-row">
              <td className="p-3">{t.subtotal}</td>
              <td className="p-3 text-right">{taka(data.sub_total)}</td>
            </tr>
            <tr className="ty-row">
              <td className="p-3">{t["delivery-charge"]}</td>
              <td className="p-3 text-right">{taka(data.delivery)}</td>
            </tr>
            <tr>
              <td className="ty-strong p-3 font-bold">{t.total}</td>
              <td className="ty-strong p-3 text-right font-bold">{taka(data.grand_total)}</td>
            </tr>
          </tbody>
        </table>
      </div>

      {data.address && (
        <>
          <h2 className="mb-3 text-lg font-bold" style={brand}>
            {t.address}
          </h2>
          <div className="ty-card mb-6 rounded-lg p-4 text-sm leading-relaxed">
            {[data.address.name, clean(data.address.address), districtName(data.address.state)]
              .filter(Boolean)
              .map((line, index) => (
                <div key={index}>{line}</div>
              ))}
            {data.address.phone && <div>📞 {data.address.phone}</div>}
          </div>
        </>
      )}

      {data.courier_high_risk && (
        <div className="mb-6 rounded-lg border-2 border-yellow-400 bg-yellow-100 p-4 text-sm font-medium text-yellow-800">
          {t["high-risk"]}
        </div>
      )}

      <div className="ty-info mb-6 rounded-lg p-4 text-sm">{data.thank_you_message || t["default-message"]}</div>

      <h2 className="mb-3 text-lg font-bold" style={brand}>
        {t["next-heading"]}
      </h2>
      <ol className="mb-6 flex list-inside list-decimal flex-col gap-1 text-sm">
        <li>{t["next-1"]}</li>
        <li>{t["next-2"]}</li>
        <li>{t["next-3"]}</li>
      </ol>

      <div className="ty-info mb-6 rounded p-3 text-center text-sm">
        {t["track-prefix"]}{" "}
        <a
          href={`/${lang}/track-order`}
          className="font-semibold underline"
          style={brand}
        >
          {t["track-link"]}
        </a>
      </div>

      {data.upsell.length > 0 && (
        <>
          <h2 className="mb-3 text-lg font-bold" style={brand}>
            {t["upsell-heading"]}
          </h2>
          <div className="mb-6 flex flex-col gap-3">
            {data.upsell.map((product) => (
              <div key={product.id} className="ty-card flex items-center justify-between rounded-lg p-3 text-sm">
                <span>{product.name}</span>
                <a
                  href={`/${lang}/product/${product.id}-${product.url_key}`}
                  className="rounded px-3 py-1.5 text-xs font-semibold"
                  style={onBrand}
                >
                  {t.view}
                </a>
              </div>
            ))}
          </div>
        </>
      )}

      <div className="no-print mb-4 flex flex-col gap-3 sm:flex-row">
        <a href={`/${lang}`} className="flex-1 rounded py-3 text-center font-semibold" style={onBrand}>
          {t["continue-shopping"]}
        </a>

        {whatsapp && (
          <a
            href={`https://wa.me/${whatsapp}`}
            target="_blank"
            rel="noreferrer"
            className="flex-1 rounded bg-green-600 py-3 text-center font-semibold text-white"
          >
            {t.whatsapp}
          </a>
        )}
      </div>

      {supportEmail && (
        <p className="text-center text-sm">
          {t.help}{" "}
          <a href={`mailto:${supportEmail}`} className="underline" style={brand}>
            {supportEmail}
          </a>
        </p>
      )}
    </div>
  );
}
