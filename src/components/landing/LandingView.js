import css from "./landing-css";
import LandingCheckout from "./LandingCheckout";
import LandingSlider from "./LandingSlider";
import LandingTracking from "./LandingTracking";

// A landing page: the content made in the Bagisto admin, then the order form.
// It has no header, footer or cart (see the first branch of src/app/[lang]/layout.js).
export default function LandingView({ page }) {
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: css }} />
      <LandingTracking tracking={page.tracking} />

      <main
        className="mx-auto max-w-[1280px] px-5 md:px-8"
        dangerouslySetInnerHTML={{ __html: page.html }}
      />

      <LandingCheckout page={page} />
      <LandingSlider />
    </>
  );
}
