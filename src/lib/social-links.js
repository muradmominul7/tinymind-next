// The social media links of the footer. The addresses come from tinymind-next/.env.local, the same way as
// the contact widget; the names of the networks come from the language files (footer.social).
// A network without a (valid) address is not shown.
//
//   FOOTER_FACEBOOK_URL=https://www.facebook.com/yourpage
//   FOOTER_INSTAGRAM_URL=https://www.instagram.com/yourpage/

const NETWORKS = [
  ["facebook", "FOOTER_FACEBOOK_URL"],
  ["instagram", "FOOTER_INSTAGRAM_URL"],
];

export function getSocialLinks() {
  return NETWORKS.map(([key, variable]) => ({ key, url: String(process.env[variable] ?? "").trim() })).filter(
    (link) => /^https?:\/\//i.test(link.url)
  );
}
