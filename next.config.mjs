// Pictures come from Bagisto (BAGISTO_URL in .env.local). Its address is allowed here for next/image,
// so on the live site it follows BAGISTO_URL by itself.
let bagisto = null;
try {
  bagisto = new URL(String(process.env.BAGISTO_URL ?? "").trim());
} catch {
  bagisto = null;
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Kept off for now: the classic caching model is simpler for pages that depend on
  // dynamic URLs (category/product pages). Can be revisited later.
  cacheComponents: false,

  // The root layout lives in app/[lang]/layout.js, so a root-level not-found.js cannot be wrapped in it.
  // app/global-not-found.js gives the 404 page for addresses that match no route.
  experimental: {
    globalNotFound: true,

    // Live hosting allows only 100 processes/threads and 1 GB of memory for the whole account. The build
    // normally starts one worker per CPU core and hits those limits ("spawn EAGAIN", "Error creating thread").
    // So `next build` (NODE_ENV=production) runs with one worker and one page at a time. Slower, but it fits.
    // `next dev` on the local computer is not affected.
    ...(process.env.NODE_ENV === "production"
      ? { cpus: 1, staticGenerationMaxConcurrency: 1 }
      : {}),
  },

  // "/" is handled by src/app/page.js, which sends the visitor to the default language
  // of the Bagisto channel. (It used to be a fixed redirect to /en here.)

  // Browsers and search engines ask for /favicon.ico on their own. The icon is the one uploaded in the Bagisto admin,
  // served by src/app/site-icon/route.js, so that address is handed over to it.
  async rewrites() {
    return [{ source: "/favicon.ico", destination: "/site-icon" }];
  },

  // Read by components/Photo.js to know which pictures it may optimize.
  env: {
    NEXT_PUBLIC_IMAGE_HOST: bagisto ? bagisto.hostname : "",
  },

  images: {
    remotePatterns: bagisto
      ? [
          {
            protocol: bagisto.protocol.replace(":", ""),
            hostname: bagisto.hostname,
            ...(bagisto.port ? { port: bagisto.port } : {}),
            pathname: "/**",
          },
        ]
      : [],
    // A picture keeps its address when it changes (Bagisto gives a new file name), so a long cache is safe.
    minimumCacheTTL: 60 * 60 * 24 * 7,
    // On this computer tinymind-headless.test points to 127.0.0.1, which Next.js 16 refuses by default.
    // Allowed only while developing; on the live site it stays off.
    dangerouslyAllowLocalIP: process.env.NODE_ENV !== "production",
  },
};

export default nextConfig;
