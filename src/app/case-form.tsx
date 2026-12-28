"use client";

import { useState, type FormEvent } from "react";
import { KINDS, parseAmount, validate, type Case, type Errors, type Kind } from "@/lib/case";
import { Field } from "./field";

const BANKS = [
  "Access Bank", "Ecobank", "FCMB", "Fidelity Bank", "First Bank", "GTBank", "Jaiz Bank", "Keystone Bank", "Kuda",
  "Moniepoint", "OPay", "PalmPay", "Polaris Bank", "Providus Bank", "Stanbic IBTC", "Sterling Bank", "UBA",
  "Union Bank", "Unity Bank", "Wema Bank", "Zenith Bank",
];

type Props = { initial?: Case; now: string; onSave: (c: Case) => void; back: string };

export function CaseForm({ initial, now, onSave, back }: Props) {
  const [errors, setErrors] = useState<Errors>({});

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const get = (name: string) => String(data.get(name) ?? "").trim();
    const next: Case = {
      id: initial?.id ?? crypto.randomUUID(),
      bank: get("bank"),
      account: get("account"),
      kind: get("kind") as Kind,
      kobo: parseAmount(get("kobo")) ?? 0,
      date: get("date"),
      reference: get("reference"),
      other: get("other"),
      reported: get("reported"),
      tracking: get("tracking"),
      refunded: initial?.refunded ?? "",
    };
    const found = validate(next, now);
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first) form.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
    else onSave(next);
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <h1 className="text-3xl font-bold">{initial ? "Edit case" : "Add a failed payment"}</h1>
      <Field name="bank" label="Your bank" list="banks" autoComplete="off" maxLength={100} defaultValue={initial?.bank} error={errors.bank} hint="The bank that debited you." />
      <datalist id="banks">
        {BANKS.map((b) => (
          <option key={b} value={b} />
        ))}
      </datalist>
      <Field name="account" label="Account number that was debited" inputMode="numeric" autoComplete="off" maxLength={20} defaultValue={initial?.account} hint="The CBN asks for this. Never type your PIN, password or card number." />
      <div>
        <label htmlFor="kind" className="font-semibold">
          What failed?
        </label>
        <select id="kind" name="kind" className="field" defaultValue={initial?.kind ?? "transfer"}>
          {Object.entries(KINDS).map(([value, k]) => (
            <option key={value} value={value}>
              {k.label}
            </option>
          ))}
        </select>
      </div>
      <Field name="kobo" label="Amount in naira" inputMode="decimal" autoComplete="off" placeholder="25,000" defaultValue={initial ? initial.kobo / 100 : undefined} error={errors.kobo} />
      <Field name="date" label="Day it happened" type="date" max={now} defaultValue={initial?.date} error={errors.date} />
      <Field name="reference" label="Transaction reference (optional)" autoComplete="off" maxLength={200} defaultValue={initial?.reference} hint="It is on your receipt or debit alert." />
      <Field name="other" label="Who you were paying (optional)" autoComplete="off" maxLength={200} defaultValue={initial?.other} />
      <fieldset className="space-y-5 border-t border-line pt-5">
        <legend className="pr-3 text-lg font-bold">Your report to the bank</legend>
        <p className="text-soft">Leave this empty if you have not told your bank yet.</p>
        <Field name="reported" label="Day you told the bank" type="date" max={now} defaultValue={initial?.reported} error={errors.reported} />
        <Field name="tracking" label="Bank's tracking number" autoComplete="off" maxLength={200} defaultValue={initial?.tracking} hint="The bank must give you one. Ask for it if they did not." />
      </fieldset>
      <div className="flex gap-3">
        <button className="btn-main grow">Save case</button>
        <a href={back} className="btn">
          Cancel
        </a>
      </div>
    </form>
  );
}
