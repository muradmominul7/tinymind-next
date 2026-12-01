// Base codes of Meta Pixel and GA4 for the landing page (same as the old Blade page).
// The ids come from the backend (config/tracking.php: META_PIXEL_ID, GA4_MEASUREMENT_ID).
// They are plain script tags in the server's HTML, so fbq and gtag exist before the form starts.
//
// NOTE: this is a straight copy of what the old landing page did. When tracking is set up for the whole
// site, these base codes move to one shared place and the events get an event_id for deduplication.

const ID = /^[A-Za-z0-9_-]{3,40}$/;

export default function LandingTracking({ tracking }) {
  const pixelId = ID.test(tracking?.meta_pixel_id ?? "") ? tracking.meta_pixel_id : "";
  const ga4Id = ID.test(tracking?.ga4_measurement_id ?? "") ? tracking.ga4_measurement_id : "";

  return (
    <>
      {pixelId && (
        <>
          <script
            dangerouslySetInnerHTML={{
              __html: `!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init',${JSON.stringify(pixelId)});fbq('track','PageView');`,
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
              __html: `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config',${JSON.stringify(ga4Id)});`,
            }}
          />
        </>
      )}
    </>
  );
}
