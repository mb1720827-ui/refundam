"use client";

import { useState, type FormEvent } from "react";
import { KINDS, parseAmount, validate, type Case, type Errors, type Kind } from "@/lib/case";
import { clearDraft, loadDraft, saveDraft } from "@/lib/store";
import { Field } from "./field";

const BANKS = [
  "Access Bank", "Ecobank", "FCMB", "Fidelity Bank", "First Bank", "GTBank", "Jaiz Bank", "Keystone Bank", "Kuda",
  "Moniepoint", "OPay", "PalmPay", "Polaris Bank", "Providus Bank", "Stanbic IBTC", "Sterling Bank", "UBA",
  "Union Bank", "Unity Bank", "Wema Bank", "Zenith Bank",
];

type Props = { initial?: Case; now: string; onSave: (c: Case) => void; back: string };

export function CaseForm({ initial, now, onSave, back }: Props) {
  const [errors, setErrors] = useState<Errors>({});
  // Only a new case has a draft. An old draft of an edit could overwrite newer changes to that case.
  const [start] = useState<Record<string, string | undefined>>(() => (initial ? { ...initial, kobo: String(initial.kobo / 100) } : loadDraft()));
  const [told, setTold] = useState(initial ? Boolean(initial.reported) : start.told === "yes");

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
    <form
      onSubmit={submit}
      onChange={(e) => !initial && saveDraft(Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>)}
      noValidate className="space-y-10"
    >
      <h1 className="display text-4xl">{initial ? "Edit this case" : "What payment failed?"}</h1>

      <div className="space-y-6">
        <div>
          <label htmlFor="kind" className="font-semibold">
            Type of payment
          </label>
          <select id="kind" name="kind" className="field" defaultValue={start.kind ?? "transfer"}>
            {Object.entries(KINDS).map(([value, k]) => (
              <option key={value} value={value}>
                {k.label}
              </option>
            ))}
          </select>
        </div>
        <Field name="kobo" label="Amount in naira" inputMode="decimal" autoComplete="off" placeholder="25,000" maxLength={20} defaultValue={start.kobo} error={errors.kobo} />
        <Field name="date" label="Day it happened" type="date" max={now} defaultValue={start.date} error={errors.date} />
        <Field name="bank" label="Bank that debited you" list="banks" autoComplete="off" maxLength={100} defaultValue={start.bank} error={errors.bank} />
        <datalist id="banks">
          {BANKS.map((b) => (
            <option key={b} value={b} />
          ))}
        </datalist>
        <Field name="account" label="Your account number" optional inputMode="numeric" autoComplete="off" maxLength={20} defaultValue={start.account} hint="The CBN asks for this in the letter. Never type your PIN, password or card number." />
        <Field name="reference" label="Transaction reference" optional autoComplete="off" autoCapitalize="none" spellCheck={false} maxLength={200} defaultValue={start.reference} hint="It is on your receipt or debit alert." />
        <Field name="other" label="Who you were paying" optional autoComplete="off" maxLength={200} defaultValue={start.other} />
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
              <input type="radio" name="told" value={value ? "yes" : "no"} className="sr-only" checked={told === value} onChange={() => setTold(value as boolean)} />
              {label}
            </label>
          ))}
        </div>
        {told && (
          <>
            <Field name="reported" label="Day you told them" type="date" max={now} defaultValue={start.reported} error={errors.reported} />
            <Field name="tracking" label="Tracking number they gave you" autoComplete="off" autoCapitalize="none" spellCheck={false} maxLength={200} defaultValue={start.tracking} hint="Leave this empty if they did not give you one." />
          </>
        )}
      </fieldset>

      <div className="flex flex-wrap gap-3">
        <button className="btn-main grow">Save case</button>
        <a href={back} className="btn" onClick={() => !initial && clearDraft()}>
          Cancel
        </a>
      </div>
    </form>
  );
}
