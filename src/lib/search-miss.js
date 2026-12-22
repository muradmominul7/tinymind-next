// Tells the backend about a search that found nothing (only the words are sent), once per page visit.
const sent = new Set();

export function reportSearchMiss(term, lang) {
  const key = `${lang}:${term.toLowerCase()}`;
  if (sent.has(key)) return;
  sent.add(key);

  fetch("/api/search/miss", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ term, lang }),
    keepalive: true,
  }).catch(() => sent.delete(key));
}
