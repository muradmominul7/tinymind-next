"use client";

import { useState } from "react";
import { submitQuestion } from "@/actions/question";
import { useMemberName } from "./useMemberName";

const field =
  "w-full rounded-xl border border-subtle bg-white px-4 py-2.5 text-base text-heading outline-none focus:border-brand-alt";

// "Ask about this product" form of the questions tab. All texts come from the dictionary (product.questionForm).
// A signed-in customer needs no name (the account's name is used).
export default function QuestionForm({ productId, lang, labels }) {
  const member = useMemberName(); // undefined = loading, null = not signed in, "name" = signed in
  const [name, setName] = useState("");
  const [question, setQuestion] = useState("");
  const [website, setWebsite] = useState("");
  const [status, setStatus] = useState("idle"); // idle | sending | submitted | invalid | failed

  async function onSubmit(event) {
    event.preventDefault();
    if (status === "sending") return;

    if ((!member && !name.trim()) || question.trim().length < 3) {
      setStatus("invalid");
      return;
    }

    setStatus("sending");
    const result = await submitQuestion({ lang, productId, name, question, website });
    setStatus(result.status);
  }

  if (status === "submitted") {
    return (
      <p role="status" className="rounded-xl bg-secondary p-4 font-semibold text-brand">
        {labels.success}
      </p>
    );
  }

  const message = { invalid: labels.invalid, failed: labels.failed }[status];

  return (
    <form onSubmit={onSubmit} noValidate className="max-w-xl border-t border-subtle pt-6">
      <h3 className="mb-4 text-lg font-bold text-heading">{labels.title}</h3>

      {member && <p className="mb-4 text-sm font-semibold text-brand">{labels.postingAs.replace("{name}", member)}</p>}

      {!member && (
        <div className="mb-4">
          <label htmlFor="question-name" className="mb-1 block text-sm font-semibold text-heading">
            {labels.name}
          </label>
          <input
            id="question-name"
            name="name"
            type="text"
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={80}
            autoComplete="name"
            className={field}
          />
        </div>
      )}

      <div className="mb-4">
        <label htmlFor="question-text" className="mb-1 block text-sm font-semibold text-heading">
          {labels.question}
        </label>
        <textarea
          id="question-text"
          name="question"
          rows={4}
          value={question}
          onChange={(event) => {
            setQuestion(event.target.value);
            if (status === "invalid") setStatus("idle");
          }}
          maxLength={1000}
          className={field}
        />
      </div>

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
        className="rounded-xl bg-brand px-6 py-2.5 font-semibold text-white hover:bg-brand-alt disabled:opacity-60"
      >
        {status === "sending" ? labels.sending : labels.submit}
      </button>

      <p role="status" aria-live="polite" className="mt-3 min-h-5 text-sm text-red-600">
        {message}
      </p>
    </form>
  );
}
