import { localizeLink } from "@/lib/site-content";

// Links the admin wrote as "/shop" or "https://<backend>/..." become storefront links of the visitor's language.
function localizeHtml(html, lang, codes) {
  return html.replace(/\bhref\s*=\s*(["'])([^"']*)\1/gi, (match, quote, url) => {
    const value = url.trim();
    const isPath = value.startsWith("/") && !value.startsWith("//");
    if (!isPath && !/^https?:\/\//i.test(value)) return match;
    return `href=${quote}${localizeLink(value, lang, codes)}${quote}`;
  });
}

// The old Bagisto shop showed images late with a script: <img src="" data-src="https://..." class="lazy">.
// Nothing runs that script here, so such an image stayed empty. Here the real address goes into src
// (and data-srcset into srcset) and the browser's own lazy loading takes over.
export function activateLazyImages(html) {
  return html.replace(/<img\b[^>]*>/gi, (tag) => {
    const lazySrc = tag.match(/\sdata-(?:src|original)\s*=\s*(["'])([^"']*)\1/i);
    const lazySrcset = tag.match(/\sdata-srcset\s*=\s*(["'])([^"']*)\1/i);
    if (!lazySrc && !lazySrcset) return tag;

    const out = tag
      .replace(/\ssrc\s*=\s*(["'])[^"']*\1/i, "")
      .replace(/\ssrcset\s*=\s*(["'])[^"']*\1/i, "")
      .replace(/\sdata-(?:src|original|srcset)\s*=\s*(["'])[^"']*\1/gi, "");

    let added = "";
    if (lazySrc?.[2]) added += ` src="${lazySrc[2]}"`;
    if (lazySrcset?.[2]) added += ` srcset="${lazySrcset[2]}"`;
    if (!/\sloading\s*=/i.test(out)) added += ` loading="lazy"`;

    return out.replace(/^<img\b/i, `<img${added}`);
  });
}

// A block spans the whole screen (like the banner), not just the content width, when its HTML carries the
// class "tm-full" or "home-offer" (the offer strip under the banner). The shop owner opts in by putting
// "tm-full" on the outer element of any block in the admin.
export function isFullWidthBlock(section) {
  return section.type === "static_content" && /\b(?:tm-full|home-offer)\b/.test(section.html ?? "");
}

// A free HTML/CSS block (admin: Static Content). Written by the shop owner in the admin, so it is
// trusted and shown as it is. Use class names that start with "tm-" in the CSS so they never clash.
export default function StaticSection({ section, lang, codes }) {
  const html = activateLazyImages(localizeHtml(section.html ?? "", lang, codes));

  return (
    <section
      data-home-static
      className={isFullWidthBlock(section) ? "relative left-1/2 w-screen -translate-x-1/2" : undefined}
    >
      {section.css ? <style dangerouslySetInnerHTML={{ __html: section.css }} /> : null}
      <div dangerouslySetInnerHTML={{ __html: html }} />
    </section>
  );
}
