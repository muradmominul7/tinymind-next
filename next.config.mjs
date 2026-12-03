/** @type {import('next').NextConfig} */
const nextConfig = {
  // Kept off for now: the classic caching model is simpler for pages that depend on
  // dynamic URLs (category/product pages). Can be revisited later.
  cacheComponents: false,

  // The root layout lives in app/[lang]/layout.js, so a root-level not-found.js cannot be wrapped in it.
  // app/global-not-found.js gives the 404 page for addresses that match no route.
  experimental: {
    globalNotFound: true,
  },

  // "/" is handled by src/app/page.js, which sends the visitor to the default language
  // of the Bagisto channel. (It used to be a fixed redirect to /en here.)
};

export default nextConfig;
