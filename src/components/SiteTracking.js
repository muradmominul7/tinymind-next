import { getTrackingConfig } from "@/lib/tracking";
import RouteTracker from "./RouteTracker";

// Base codes of Meta Pixel and GA4 for the whole shop (the landing pages have their own, in
// components/landing/LandingTracking.js, and a layout without this component).
// They are plain script tags in the server's HTML, so fbq and gtag exist before the page starts.
// Neither code sends the first page view by itself: RouteTracker sends every page view, so a visit is
// counted once, and so is every page opened without a reload.
export default async function SiteTracking() {
  const { pixelId, ga4Id } = await getTrackingConfig();
  if (!pixelId && !ga4Id) return null;

  return (
    <>
      {pixelId && (
        <>
          <script
            dangerouslySetInnerHTML={{
              __html: `!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init',${JSON.stringify(pixelId)});`,
            }}
          />
          <noscript>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              height="1"
              width="1"
              style={{ display: "none" }}
              alt=""
              src={`https://www.facebook.com/tr?id=${pixelId}&ev=PageView&noscript=1`}
            />
          </noscript>
        </>
      )}

      {ga4Id && (
        <>
          <script async src={`https://www.googletagmanager.com/gtag/js?id=${ga4Id}`} />
          <script
            dangerouslySetInnerHTML={{
              __html: `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config',${JSON.stringify(ga4Id)},{send_page_view:false});`,
            }}
          />
        </>
      )}

      <RouteTracker />
    </>
  );
}
