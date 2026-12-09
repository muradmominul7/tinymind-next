"use client";

import Link from "next/link";
import { useState } from "react";
import { submitReview } from "@/actions/review";
import { useMemberName } from "./useMemberName";

const field =
  "w-full rounded-xl border border-subtle bg-white px-4 py-2.5 text-base text-heading outline-none focus:border-brand-alt";

// "Write a review" form of the product page (reviews tab). All texts come from the dictionary (product.reviewForm).
// A signed-in customer needs no name (the account's name is used) and is published at once.
// A visitor who is not signed in is told that the review is shown after the admin approves it.
export default function ReviewForm({ productId, lang, labels }) {
  const member = useMemberName(); // undefined = loading, null = not signed in, "name" = signed in
  const [name, setName] = useState("");
  const [rating, setRating] = useState(0);
  const [title, setTitle] = useState("");
  const [comment, setComment] = useState("");
  const [website, setWebsite] = useState("");
  const [status, setStatus] = useState("idle"); // idle | sending | submitted | published | invalid | loginRequired | failed

  const number = new Intl.NumberFormat(lang === "bn" ? "bn-BD" : "en-US");

  async function onSubmit(event) {
    event.preventDefault();
    if (status === "sending") return;

    if ((!member && !name.trim()) || !title.trim() || !comment.trim() || rating < 1) {
      setStatus("invalid");
      return;
    }

    setStatus("sending");
    const result = await submitReview({ lang, productId, name, rating, title, comment, website });
    setStatus(result.status);
  }

  if (status === "submitted" || status === "published") {
    return (
      <p role="status" className="rounded-xl bg-secondary p-4 font-semibold text-brand">
        {status === "published" ? labels.successPublished : labels.success}
      </p>
    );
  }

  const message = {
    invalid: labels.invalid,
    loginRequired: labels.loginRequired,
    failed: labels.failed,
  }[status];

  return (
    <form onSubmit={onSubmit} noValidate className="max-w-xl border-t border-subtle pt-6">
      <h3 className="mb-4 text-lg font-bold text-heading">{labels.title}</h3>

      {member && <p className="mb-4 text-sm font-semibold text-brand">{labels.postingAs.replace("{name}", member)}</p>}

      {member === null && (
        <p className="mb-4 rounded-xl bg-secondary p-3 text-sm">
          {labels.guestNotice}{" "}
          <Link href={`/${lang}/login`} className="font-semibold underline">
            {labels.loginLink}
          </Link>
        </p>
      )}

      <div className="mb-4">
        <p id="review-rating-label" className="mb-1 text-sm font-semibold text-heading">
          {labels.rating}
        </p>
        <div role="radiogroup" aria-labelledby="review-rating-label" className="flex gap-1">
          {[1, 2, 3, 4, 5].map((value) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={rating === value}
              aria-label={labels.ratingOption.replace("{count}", number.format(value))}
              onClick={() => {
                setRating(value);
                if (status === "invalid") setStatus("idle");
              }}
              className={`text-3xl leading-none ${value <= rating ? "text-yellow-500" : "text-gray-300"}`}
            >
              ★
            </button>
          ))}
        </div>
      </div>

      {!member && (
        <div className="mb-4">
          <label htmlFor="review-name" className="mb-1 block text-sm font-semibold text-heading">
            {labels.name}
          </label>
          <input
            id="review-name"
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
        <label htmlFor="review-title" className="mb-1 block text-sm font-semibold text-heading">
          {labels.reviewTitle}
        </label>
        <input
          id="review-title"
          name="title"
          type="text"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          maxLength={120}
          className={field}
        />
      </div>

      <div className="mb-4">
        <label htmlFor="review-comment" className="mb-1 block text-sm font-semibold text-heading">
          {labels.comment}
        </label>
        <textarea
          id="review-comment"
          name="comment"
          rows={4}
          value={comment}
          onChange={(event) => setComment(event.target.value)}
          maxLength={2000}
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
        {status === "loginRequired" && (
          <>
            {" "}
            <Link href={`/${lang}/login`} className="font-semibold underline">
              {labels.loginLink}
            </Link>
          </>
        )}
      </p>
    </form>
  );
}
