"use client";

import { defaultAddressAction, deleteAddressAction, saveAddressAction } from "@/actions/account";
import { useActionState, useState } from "react";
import { BigPinIcon } from "./account-icons";

const field = "mt-1 block w-full rounded-lg border border-subtle bg-white px-3 py-2.5 text-body outline-none focus:border-brand";
const small = "rounded-lg border border-subtle px-3 py-1.5 text-sm font-semibold text-heading hover:bg-secondary";

// The form to add an address or change one. "initial" holds the values of the address being changed.
// The first address, and the address that is already the default, are always saved as the default.
function AddressForm({ lang, labels, districts, initial, forceDefault, onCancel }) {
  const [state, action, pending] = useActionState(saveAddressAction, { error: null });
  const value = (key) => state[key] ?? initial[key] ?? "";

  return (
    <form action={action} className="space-y-4 rounded-lg border border-subtle p-4">
      <input type="hidden" name="lang" value={lang} />
      {initial.id && <input type="hidden" name="id" value={initial.id} />}
      {forceDefault && <input type="hidden" name="isDefault" value="1" />}

      <label className="block text-sm font-medium text-heading">
        {labels.addressName}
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
        {labels.district}
        <select name="district" defaultValue={value("district")} required className={field}>
          <option value="">{labels.chooseDistrict}</option>
          {districts.map((d) => (
            <option key={d.code} value={d.code}>
              {d.name}
            </option>
          ))}
        </select>
      </label>

      <label className="block text-sm font-medium text-heading">
        {labels.addressLine}
        <input
          name="address"
          type="text"
          defaultValue={value("address")}
          autoComplete="street-address"
          maxLength={250}
          required
          className={field}
        />
      </label>

      {!forceDefault && (
        <label className="flex items-center gap-2 text-sm text-heading">
          <input
            name="isDefault"
            type="checkbox"
            value="1"
            defaultChecked={state.isDefault ?? initial.isDefault ?? false}
          />
          {labels.setDefaultLabel}
        </label>
      )}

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
          {pending ? labels.wait : labels.saveAddress}
        </button>
        <button type="button" onClick={onCancel} className={small}>
          {labels.cancel}
        </button>
      </div>
    </form>
  );
}

// Delete needs a second click, so an address is not lost by a slip.
function DeleteAddress({ lang, labels, id }) {
  const [asking, setAsking] = useState(false);

  if (!asking) {
    return (
      <button type="button" onClick={() => setAsking(true)} className={small}>
        {labels.deleteAddress}
      </button>
    );
  }

  return (
    <form action={deleteAddressAction} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="lang" value={lang} />
      <input type="hidden" name="id" value={id} />
      <span className="text-sm text-body">{labels.confirmDelete}</span>
      <button type="submit" className="rounded-lg bg-red-600 px-3 py-1.5 text-sm font-semibold text-white">
        {labels.confirmYes}
      </button>
      <button type="button" onClick={() => setAsking(false)} className={small}>
        {labels.cancel}
      </button>
    </form>
  );
}

// addresses: [{ id, name, phone, district (code), districtName, address, isDefault }], already in the order to show.
// title: the name of the page; notice: "saved" | "deleted" | "default" | "failed" | null
export default function AddressBook({ lang, labels, title, districts, addresses, notice }) {
  const [mode, setMode] = useState(null); // null | "new" | an address id

  const message = {
    saved: labels.addressSaved,
    deleted: labels.addressDeleted,
    default: labels.addressDefaulted,
    failed: labels.addressFailed,
  }[notice];

  return (
    <div className="space-y-4">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold text-heading">{title}</h1>
        {mode !== "new" && (
          <button
            type="button"
            onClick={() => setMode("new")}
            className="rounded-lg border border-subtle bg-white px-6 py-3 text-base font-medium text-brand hover:bg-secondary"
          >
            {labels.addAddress}
          </button>
        )}
      </div>

      {message && (
        <p
          role="status"
          className={`rounded-lg px-3 py-2 text-sm ${
            notice === "failed" ? "bg-red-50 text-red-700" : "bg-green-50 text-green-800"
          }`}
        >
          {message}
        </p>
      )}

      {mode === "new" && (
        <AddressForm
          lang={lang}
          labels={labels}
          districts={districts}
          initial={{}}
          forceDefault={addresses.length === 0}
          onCancel={() => setMode(null)}
        />
      )}

      {addresses.length === 0 && mode !== "new" && (
        <div className="flex flex-col items-center gap-4 py-16 text-center">
          <BigPinIcon className="text-slate-300" />
          <p className="text-lg text-heading">{labels.noAddresses}</p>
        </div>
      )}

      <ul className="space-y-3">
        {addresses.map((item) =>
          mode === item.id ? (
            <li key={item.id}>
              <AddressForm
                lang={lang}
                labels={labels}
                districts={districts}
                initial={item}
                forceDefault={item.isDefault}
                onCancel={() => setMode(null)}
              />
            </li>
          ) : (
            <li key={item.id} className="rounded-lg border border-subtle p-4">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-semibold text-heading">{item.name}</p>
                {item.isDefault && (
                  <span className="rounded-full bg-brand/10 px-2 py-0.5 text-xs font-semibold text-brand">
                    {labels.defaultBadge}
                  </span>
                )}
              </div>
              {item.phone && <p className="mt-1 text-sm text-body">{item.phone}</p>}
              <p className="mt-1 text-sm text-body">{[item.address, item.districtName].filter(Boolean).join(", ")}</p>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button type="button" onClick={() => setMode(item.id)} className={small}>
                  {labels.editAddress}
                </button>

                {!item.isDefault && (
                  <form action={defaultAddressAction}>
                    <input type="hidden" name="lang" value={lang} />
                    <input type="hidden" name="id" value={item.id} />
                    <button type="submit" className={small}>
                      {labels.makeDefault}
                    </button>
                  </form>
                )}

                <DeleteAddress lang={lang} labels={labels} id={item.id} />
              </div>
            </li>
          )
        )}
      </ul>

    </div>
  );
}
