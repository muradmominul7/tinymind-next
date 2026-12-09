// The visitor's device fingerprint, the same one the landing pages make (cookie "device_hash"),
// so one device has one hash on every page. Browser only: call it when the form is submitted.
// The order guard in tinymind-headless uses it to block a device and to find a duplicate order.

function cookie(name) {
  const match = document.cookie.match(new RegExp("(^|; )" + name + "=([^;]*)"));
  return match ? decodeURIComponent(match[2]) : "";
}

export function ensureDeviceHash() {
  if (typeof document === "undefined") return "";

  const saved = cookie("device_hash");
  if (saved) return saved;

  const raw = [
    navigator.userAgent || "",
    navigator.language || "",
    screen.width + "x" + screen.height,
    new Date().getTimezoneOffset(),
  ].join("|");
  let hash = 0;
  for (let i = 0; i < raw.length; i += 1) {
    hash = (hash << 5) - hash + raw.charCodeAt(i);
    hash |= 0;
  }
  const value = "fp_" + Math.abs(hash);
  document.cookie = "device_hash=" + encodeURIComponent(value) + ";path=/;max-age=31536000";

  return value;
}
