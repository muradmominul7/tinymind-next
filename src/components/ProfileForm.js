"use client";

import { updateProfileAction } from "@/actions/account";
import { useActionState } from "react";

const field = "mt-1 block w-full rounded-lg border border-subtle bg-white px-3 py-2.5 text-body outline-none focus:border-brand";

// Name, mobile number and the optional gender and date of birth.
// Bagisto ignores an empty gender or date, so once one is given it can be changed but not removed:
// the empty choice is then no longer offered and the date becomes required.
export default function ProfileForm({ lang, labels, initial, maxDate, onCancel }) {
  const [state, action, pending] = useActionState(updateProfileAction, { error: null });
  const value = (key) => state[key] ?? initial[key] ?? "";

  const genders = [
    ["Male", labels.genderMale],
    ["Female", labels.genderFemale],
    ["Other", labels.genderOther],
  ];

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="lang" value={lang} />

      <label className="block text-sm font-medium text-heading">
        {labels.name}
        <input name="name" type="text" defaultValue={value("name")} autoComplete="name" required className={field} />
      </label>

      <label className="block text-sm font-medium text-heading">
        {labels.phone}
        <input
          name="phone"
          type="tel"
          inputMode="tel"
          defaultValue={value("phone")}
          autoComplete="tel"
          required
          className={field}
        />
      </label>

      <label className="block text-sm font-medium text-heading">
        {labels.gender} <span className="font-normal text-body">{labels.optional}</span>
        <select name="gender" defaultValue={value("gender")} required={Boolean(initial.gender)} className={field}>
          {!initial.gender && <option value="">{labels.genderNone}</option>}
          {genders.map(([code, text]) => (
            <option key={code} value={code}>
              {text}
            </option>
          ))}
        </select>
      </label>

      <label className="block text-sm font-medium text-heading">
        {labels.birthDate} <span className="font-normal text-body">{labels.optional}</span>
        <input
          name="birthDate"
          type="date"
          defaultValue={value("birthDate")}
          min="1900-01-01"
          max={maxDate}
          required={Boolean(initial.birthDate)}
          className={field}
        />
      </label>

      <p className="text-sm text-body">{labels.cannotClear}</p>

      {state.error && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {state.error}
        </p>
      )}

      <div className="flex flex-wrap gap-3">
        <button
          type="submit"
          disabled={pending}
          className="rounded-lg bg-brand px-4 py-2.5 font-semibold text-white disabled:opacity-60"
        >
          {pending ? labels.wait : labels.save}
        </button>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-subtle px-4 py-2.5 font-semibold text-heading hover:bg-secondary"
          >
            {labels.cancel}
          </button>
        )}
      </div>
    </form>
  );
}
