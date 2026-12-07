"use client";

import { sendReturnMessageAction } from "@/actions/rma";
import { useActionState } from "react";

// A message on a request (text only).
export default function RmaMessageForm({ lang, labels, id }) {
  const [state, action, pending] = useActionState(sendReturnMessageAction, { error: null });

  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="lang" value={lang} />
      <input type="hidden" name="id" value={id} />

      <textarea
        name="message"
        rows={3}
        maxLength={2000}
        required
        placeholder={labels.messagePlaceholder}
        aria-label={labels.messages}
        className="block w-full rounded-lg border border-subtle bg-white px-3 py-2.5 text-body outline-none focus:border-brand"
      />

      {state.error && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="rounded-lg bg-brand px-4 py-2.5 font-semibold text-white disabled:opacity-60"
      >
        {pending ? labels.sending : labels.sendMessage}
      </button>
    </form>
  );
}
