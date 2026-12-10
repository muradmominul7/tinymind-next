// Browser helpers for the checkout lead capture (the half-filled checkout form saved as a lead).
// The cookie names are the ones the landing pages use, so one visitor stays one lead across both.

function cookie(name) {
  const match = document.cookie.match(new RegExp("(^|; )" + name + "=([^;]*)"));
  return match ? decodeURIComponent(match[2]) : "";
}

export function leadSessionKey() {
  const saved = cookie("lead_session");
  if (saved) return saved;

  const key = "sess_" + Date.now() + "_" + Math.random().toString(36).slice(2);
  document.cookie = "lead_session=" + encodeURIComponent(key) + ";path=/;max-age=604800";

  return key;
}

export function leadBrowserData() {
  const ga = cookie("_ga").split(".");

  return {
    fbp: cookie("_fbp"),
    fbc: cookie("_fbc"),
    ga_client_id: ga.length >= 4 ? ga[2] + "." + ga[3] : "",
  };
}
