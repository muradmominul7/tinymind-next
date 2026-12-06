"use client";

import { useState } from "react";
import ChangeEmailForm from "./ChangeEmailForm";
import ChangePasswordForm from "./ChangePasswordForm";
import ProfileForm from "./ProfileForm";

const outline =
  "rounded-lg border border-subtle bg-white px-6 py-3 text-base font-medium text-brand hover:bg-secondary";

// The profile page: the details as rows and an Edit button that opens the form; below them the e-mail and
// the password, each in its own box.
// initial: { name, phone, gender, birthDate, email }; notice: "profile" | "password" | "email" | null
export default function ProfilePanel({ lang, labels, common, initial, maxDate, notice }) {
  const [editing, setEditing] = useState(false);

  const message = { profile: labels.profileSaved, password: labels.passwordSaved, email: labels.emailUpdated }[notice];
  const gender = { Male: labels.genderMale, Female: labels.genderFemale, Other: labels.genderOther }[initial.gender];
  const birth = initial.birthDate
    ? new Intl.DateTimeFormat(lang === "bn" ? "bn-BD" : "en-GB", {
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "UTC",
      }).format(new Date(`${initial.birthDate}T00:00:00Z`))
    : "";

  const rows = [
    [labels.name, initial.name],
    [labels.phone, initial.phone],
    [labels.gender, gender],
    [labels.birthDate, birth],
    [labels.email, initial.email],
  ];

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold text-heading">{labels.profile}</h1>
        {!editing && (
          <button type="button" onClick={() => setEditing(true)} className={outline}>
            {labels.editProfile}
          </button>
        )}
      </div>

      {message && (
        <p role="status" className="mb-4 rounded-lg bg-green-50 px-3 py-2 text-sm text-green-800">
          {message}
        </p>
      )}

      {editing ? (
        <div className="rounded-xl border border-subtle bg-white p-5">
          <ProfileForm
            lang={lang}
            labels={labels}
            initial={initial}
            maxDate={maxDate}
            onCancel={() => setEditing(false)}
          />
        </div>
      ) : (
        <dl>
          {rows.map(([label, value]) => (
            <div
              key={label}
              className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-4 border-b border-subtle px-2 py-5 sm:px-8"
            >
              <dt className="text-base text-heading">{label}</dt>
              <dd className="break-words text-base text-body">{value || labels.notSet}</dd>
            </div>
          ))}
        </dl>
      )}

      {!initial.email && <p className="mt-6 text-sm text-body">{labels.addEmailNotice}</p>}

      <div className="mt-8 space-y-4">
        <div className="rounded-xl border border-subtle bg-white p-5">
          <ChangeEmailForm lang={lang} labels={labels} common={common} hasEmail={Boolean(initial.email)} />
        </div>

        <div className="rounded-xl border border-subtle bg-white p-5">
          <details>
            <summary className="cursor-pointer text-sm font-semibold text-brand underline">
              {labels.passwordTitle}
            </summary>
            <div className="mt-4">
              <ChangePasswordForm lang={lang} labels={labels} common={common} />
            </div>
          </details>
        </div>
      </div>
    </div>
  );
}
