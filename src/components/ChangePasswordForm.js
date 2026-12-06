"use client";

import { changePasswordAction } from "@/actions/account";
import { useActionState } from "react";
import PasswordField from "./PasswordField";

// Current password, new password and the new password again.
export default function ChangePasswordForm({ lang, labels, common }) {
  const [state, action, pending] = useActionState(changePasswordAction, { error: null });

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="lang" value={lang} />

      <PasswordField label={labels.currentPassword} name="current" autoComplete="current-password" labels={common} />
      <PasswordField
        label={labels.newPassword}
        name="password"
        autoComplete="new-password"
        minLength={6}
        labels={common}
      />
      <PasswordField
        label={labels.confirmPassword}
        name="confirm"
        autoComplete="new-password"
        minLength={6}
        labels={common}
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
        {pending ? labels.wait : labels.changePassword}
      </button>
    </form>
  );
}
