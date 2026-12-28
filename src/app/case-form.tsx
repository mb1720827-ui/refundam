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
  const [told, setTold] = useState(Boolean(initial?.reported));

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
    if (told && !next.reported) found.reported = "Choose the day you told the bank.";
    setErrors(found);
    // Page order, so focus lands on the first problem the user would reach.
    const first = [...form.querySelectorAll<HTMLElement>("[name]")].find((el) => (el.getAttribute("name") ?? "") in found);
    if (first) first.focus();
    else onSave(next);
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-10">
      <h1 className="display text-4xl">{initial ? "Edit this case" : "What payment failed?"}</h1>

      <div className="space-y-6">
        <div>
          <label htmlFor="kind" className="font-semibold">
            Type of payment
          </label>
          <select id="kind" name="kind" className="field" defaultValue={initial?.kind ?? "transfer"}>
            {Object.entries(KINDS).map(([value, k]) => (
              <option key={value} value={value}>
                {k.label}
              </option>
            ))}
          </select>
        </div>
        <Field name="kobo" label="Amount in naira" inputMode="decimal" autoComplete="off" placeholder="25,000" maxLength={20} defaultValue={initial ? initial.kobo / 100 : undefined} error={errors.kobo} />
        <Field name="date" label="Day it happened" type="date" max={now} defaultValue={initial?.date} error={errors.date} />
        <Field name="bank" label="Bank that debited you" list="banks" autoComplete="off" maxLength={100} defaultValue={initial?.bank} error={errors.bank} />
        <datalist id="banks">
          {BANKS.map((b) => (
            <option key={b} value={b} />
          ))}
        </datalist>
        <Field name="account" label="Your account number" optional inputMode="numeric" autoComplete="off" maxLength={20} defaultValue={initial?.account} hint="The CBN asks for this in the letter. Never type your PIN, password or card number." />
        <Field name="reference" label="Transaction reference" optional autoComplete="off" autoCapitalize="none" spellCheck={false} maxLength={200} defaultValue={initial?.reference} hint="It is on your receipt or debit alert." />
        <Field name="other" label="Who you were paying" optional autoComplete="off" maxLength={200} defaultValue={initial?.other} />
      </div>

      <fieldset className="space-y-6">
        <legend className="display mb-4 text-2xl">Have you told your bank?</legend>
        <div className="grid grid-cols-2 gap-3">
          {[
            [false, "Not yet"],
            [true, "Yes"],
          ].map(([value, label]) => (
            <label
              key={String(label)}
              className="btn gap-2 has-checked:border-action has-checked:bg-action has-checked:text-on-action has-focus-visible:outline-3 has-focus-visible:outline-offset-3 has-focus-visible:outline-action"
            >
              <input type="radio" name="told" className="sr-only" checked={told === value} onChange={() => setTold(value as boolean)} />
              {label}
            </label>
          ))}
        </div>
        {told && (
          <>
            <Field name="reported" label="Day you told them" type="date" max={now} defaultValue={initial?.reported} error={errors.reported} />
            <Field name="tracking" label="Tracking number they gave you" autoComplete="off" autoCapitalize="none" spellCheck={false} maxLength={200} defaultValue={initial?.tracking} hint="Leave this empty if they did not give you one." />
          </>
        )}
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
