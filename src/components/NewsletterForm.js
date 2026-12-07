"use client";

import { useState } from "react";
import { subscribeNewsletter } from "@/actions/newsletter";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// The newsletter box of the footer (on the brand-coloured background). All texts come from the dictionary.
export default function NewsletterForm({ lang, labels }) {
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState("");
  const [status, setStatus] = useState("idle"); // idle | sending | subscribed | already | invalid | failed

  async function onSubmit(event) {
    event.preventDefault();
    if (status === "sending") return;

    if (!EMAIL.test(email.trim())) {
      setStatus("invalid");
      return;
    }

    setStatus("sending");
    const result = await subscribeNewsletter({ lang, email, website });

    if (result.status === "subscribed") setEmail("");
    setStatus(result.status);
  }

  const message = {
    sending: labels.sending,
    subscribed: labels.success,
    already: labels.already,
    invalid: labels.errorEmail,
    failed: labels.failed,
  }[status];

  const isProblem = status === "invalid" || status === "failed";

  return (
    <form onSubmit={onSubmit} noValidate className="w-full md:max-w-md">
      <div className="flex gap-2">
        <label htmlFor="newsletter-email" className="sr-only">
          {labels.label}
        </label>
        <input
          id="newsletter-email"
          name="email"
          type="email"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            if (status !== "sending") setStatus("idle");
          }}
          placeholder={labels.placeholder}
          autoComplete="email"
          aria-invalid={status === "invalid"}
          className="min-w-0 flex-1 rounded-xl border border-white/30 bg-white px-4 py-2.5 text-base text-heading outline-none placeholder:text-body/60 focus:border-brand-alt"
        />
        <input
          type="text"
          name="website"
          value={website}
          onChange={(event) => setWebsite(event.target.value)}
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          className="absolute -left-[9999px] h-0 w-0 opacity-0"
        />
        <button
          type="submit"
          disabled={status === "sending"}
          className="shrink-0 rounded-xl bg-brand-alt px-5 py-2.5 font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-60"
        >
          {labels.button}
        </button>
      </div>
      <p role="status" aria-live="polite" className={`mt-2 min-h-5 text-sm ${isProblem ? "text-red-200" : "text-white"}`}>
        {message}
      </p>
    </form>
  );
}
