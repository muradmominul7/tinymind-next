"use client";

import { createReturnAction } from "@/actions/rma";
import { useActionState, useState } from "react";

const field = "mt-1 block w-full rounded-lg border border-subtle bg-white px-3 py-2.5 text-body outline-none focus:border-brand";
const label = "block text-sm font-medium text-heading";

// The form of a new request for one order. Pictures are not part of it.
// items:   [{ orderItemId, name, sku, qtyOrdered, forReturnQuantity, forCancelQuantity, currentQuantity }]
// reasons: { return: [{ id, title }], cancel_items: [{ id, title }] }
// fields:  [{ id, label, type, required, options: [{ value, name }], validation }]
export default function RmaForm({ lang, labels, orderId, orderNumber, items, reasons, fields }) {
  const [state, action, pending] = useActionState(createReturnAction, { error: null });

  const [itemId, setItemId] = useState(items[0]?.orderItemId ?? "");
  const item = items.find((entry) => entry.orderItemId === itemId) ?? items[0];

  // The ways open for the chosen item, and how many pieces each allows.
  const caps = {
    return: Math.min(item.forReturnQuantity, item.currentQuantity),
    cancel_items: Math.min(item.forCancelQuantity, item.currentQuantity),
  };
  const open = ["return", "cancel_items"].filter((way) => caps[way] > 0);

  const [chosen, setChosen] = useState(open[0] ?? "return");
  const resolution = open.includes(chosen) ? chosen : (open[0] ?? "return");
  const max = Math.max(1, caps[resolution]);

  const [quantity, setQuantity] = useState(1);
  const [reasonId, setReasonId] = useState("");
  const [condition, setCondition] = useState("");
  const [information, setInformation] = useState("");
  const [agreement, setAgreement] = useState(false);
  const [answers, setAnswers] = useState({});

  const changeItem = (value) => {
    setItemId(value);
    setQuantity(1);
    setReasonId("");
    setChosen("return");
  };

  const changeResolution = (value) => {
    setChosen(value);
    setQuantity(1);
    setReasonId("");
  };

  const setAnswer = (id, value) => setAnswers((current) => ({ ...current, [id]: value }));
  const toggleAnswer = (id, value) =>
    setAnswers((current) => {
      const list = Array.isArray(current[id]) ? current[id] : [];
      return { ...current, [id]: list.includes(value) ? list.filter((entry) => entry !== value) : [...list, value] };
    });

  const ways = { return: labels.resolutionReturn, cancel_items: labels.resolutionCancel };
  const conditions = { open: labels.conditionOpen, packed: labels.conditionPacked };

  const renderField = (entry) => {
    const value = answers[entry.id];

    if (["multiselect", "checkbox"].includes(entry.type)) {
      return (
        <div className="mt-1 space-y-1">
          {entry.options.map((option) => (
            <label key={option.value} className="flex items-center gap-2 text-sm text-body">
              <input
                type="checkbox"
                checked={Array.isArray(value) && value.includes(option.value)}
                onChange={() => toggleAnswer(entry.id, option.value)}
              />
              {option.name}
            </label>
          ))}
        </div>
      );
    }

    if (entry.type === "radio") {
      return (
        <div className="mt-1 space-y-1">
          {entry.options.map((option) => (
            <label key={option.value} className="flex items-center gap-2 text-sm text-body">
              <input
                type="radio"
                name={`radio_${entry.id}`}
                checked={value === option.value}
                onChange={() => setAnswer(entry.id, option.value)}
                required={entry.required}
              />
              {option.name}
            </label>
          ))}
        </div>
      );
    }

    if (entry.type === "select") {
      return (
        <select
          value={value ?? ""}
          onChange={(event) => setAnswer(entry.id, event.target.value)}
          required={entry.required}
          className={field}
        >
          <option value="">{labels.choose}</option>
          {entry.options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.name}
            </option>
          ))}
        </select>
      );
    }

    if (entry.type === "textarea") {
      return (
        <textarea
          value={value ?? ""}
          onChange={(event) => setAnswer(entry.id, event.target.value)}
          required={entry.required}
          rows={3}
          className={field}
        />
      );
    }

    return (
      <input
        type={entry.type === "date" ? "date" : "text"}
        inputMode={entry.validation === "numeric" ? "numeric" : undefined}
        value={value ?? ""}
        onChange={(event) => setAnswer(entry.id, event.target.value)}
        required={entry.required}
        className={field}
      />
    );
  };

  return (
    <form action={action} className="space-y-5 rounded-xl border border-subtle bg-white p-5">
      <input type="hidden" name="lang" value={lang} />
      <input type="hidden" name="orderId" value={orderId} />
      <input type="hidden" name="orderItemId" value={item.orderItemId} />
      <input type="hidden" name="resolution" value={resolution} />
      <input type="hidden" name="quantity" value={quantity} />
      <input type="hidden" name="reasonId" value={reasonId} />
      <input type="hidden" name="condition" value={condition} />
      <input type="hidden" name="information" value={information} />
      <input type="hidden" name="agreement" value={agreement ? "1" : "0"} />
      {fields.flatMap((entry) =>
        [].concat(answers[entry.id] ?? []).map((value) => (
          <input key={`${entry.id}-${value}`} type="hidden" name={`field_${entry.id}`} value={value} />
        ))
      )}

      <p className="text-sm text-body">
        {labels.order}: <span className="font-semibold text-heading">#{orderNumber || orderId}</span>
      </p>

      <label className={label}>
        {labels.product}
        <select value={item.orderItemId} onChange={(event) => changeItem(event.target.value)} className={field}>
          {items.map((entry) => (
            <option key={entry.orderItemId} value={entry.orderItemId}>
              {entry.name || entry.sku}
            </option>
          ))}
        </select>
      </label>

      <fieldset>
        <legend className={label}>{labels.resolution}</legend>
        <div className="mt-1 space-y-1">
          {open.map((way) => (
            <label key={way} className="flex items-center gap-2 text-sm text-body">
              <input
                type="radio"
                name="resolutionChoice"
                checked={resolution === way}
                onChange={() => changeResolution(way)}
              />
              {ways[way]}
            </label>
          ))}
        </div>
      </fieldset>

      <label className={label}>
        {labels.quantity} <span className="font-normal text-body">({labels.upTo.replace("{max}", String(max))})</span>
        <input
          type="number"
          min={1}
          max={max}
          step={1}
          value={quantity}
          onChange={(event) => setQuantity(Math.min(max, Math.max(1, Number(event.target.value) || 1)))}
          required
          className={field}
        />
      </label>

      <label className={label}>
        {labels.reason}
        <select value={reasonId} onChange={(event) => setReasonId(event.target.value)} required className={field}>
          <option value="">{labels.chooseReason}</option>
          {(reasons[resolution] ?? []).map((reason) => (
            <option key={reason.id} value={reason.id}>
              {reason.title}
            </option>
          ))}
        </select>
      </label>

      <label className={label}>
        {labels.condition} <span className="font-normal text-body">{labels.optional}</span>
        <select value={condition} onChange={(event) => setCondition(event.target.value)} className={field}>
          <option value="">{labels.choose}</option>
          {Object.entries(conditions).map(([code, text]) => (
            <option key={code} value={code}>
              {text}
            </option>
          ))}
        </select>
      </label>

      <label className={label}>
        {labels.information} <span className="font-normal text-body">{labels.optional}</span>
        <textarea
          value={information}
          onChange={(event) => setInformation(event.target.value)}
          rows={4}
          maxLength={2000}
          className={field}
        />
      </label>

      {fields.map((entry) => (
        <div key={entry.id}>
          <p className={label}>
            {entry.label}
            {!entry.required && <span className="font-normal text-body"> {labels.optional}</span>}
          </p>
          {renderField(entry)}
        </div>
      ))}

      <label className="flex items-start gap-2 text-sm text-heading">
        <input type="checkbox" checked={agreement} onChange={(event) => setAgreement(event.target.checked)} required className="mt-1" />
        {labels.agreement}
      </label>

      {state.error && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="rounded-lg bg-brand px-5 py-2.5 font-semibold text-white disabled:opacity-60"
      >
        {pending ? labels.sending : labels.submit}
      </button>
    </form>
  );
}
