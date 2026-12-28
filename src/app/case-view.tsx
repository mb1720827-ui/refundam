"use client";

import { useState } from "react";
import {
  ACK_DAYS,
  CBN_EMAIL,
  KINDS,
  WAIT_DAYS,
  bankLetter,
  cbnLetter,
  googleCalendar,
  ics,
  mailto,
  naira,
  niceDate,
  statusOf,
  type Case,
  type Profile,
  type Status,
} from "@/lib/case";
import { download } from "./download";

const days = (n: number) => `${n} ${n === 1 ? "day" : "days"}`;

export function headline(s: Status): string {
  if (s.step === "refunded") return "Refunded";
  if (s.step === "report") return "Tell your bank today";
  if (s.step === "wait") return `${days(s.days)} until you can go to the CBN`;
  return "You can go to the CBN now";
}

function advice(c: Case, s: Status): string {
  if (s.step === "refunded") return `You marked this as paid back on ${niceDate(c.refunded)}.`;
  if (s.step === "report") return "Send the letter below or call your bank. Ask for a tracking number, then add it here.";
  if (s.step === "wait")
    return c.tracking
      ? `The bank has two weeks to fix this. If it has not by ${niceDate(s.on)}, send the CBN letter.`
      : `The bank must give you a tracking number. If it has not by ${niceDate(s.on)}, you can go to the CBN early.`;
  return s.why === "two-weeks"
    ? "The bank has had two weeks. Send the letter below to the CBN."
    : "The bank has not given you a tracking number after 3 days. Send the letter below to the CBN. If you have the number, add it to this case first.";
}

/** One box per day the bank has, so the wait is visible at a glance. */
export function DayStrip({ s, tracked }: { s: Status; tracked: boolean }) {
  if (s.step !== "wait" && s.step !== "escalate") return null;
  const total = tracked || s.day >= WAIT_DAYS ? WAIT_DAYS : ACK_DAYS;
  const past = Math.min(s.day, total);
  return (
    <div role="img" aria-label={`${past} of ${days(total)} passed`} className="flex gap-1">
      {Array.from({ length: total }, (_, i) => (
        <span
          key={i}
          className={`h-7 grow rounded-sm ${i < past ? (s.step === "escalate" ? "bg-due" : "bg-blue") : "border border-line bg-card"}`}
        />
      ))}
    </div>
  );
}

function Letter({ to, letter, note, missing }: { to: string; letter: { subject: string; body: string }; note: string; missing: boolean }) {
  const [copied, setCopied] = useState("");
  async function copy() {
    try {
      await navigator.clipboard.writeText(`${letter.subject}\n\n${letter.body}`);
      setCopied("Letter copied.");
    } catch {
      setCopied("Could not copy. Press and hold the letter to select it.");
    }
  }
  return (
    <div className="space-y-3">
      <p className="text-soft">{note}</p>
      {missing && (
        <p className="font-semibold text-due">
          This letter has missing details. Check <a href="#details" className="underline">your details</a> and the account number on this case.
        </p>
      )}
      <pre className="max-h-96 overflow-auto rounded-lg border border-line bg-card p-4 font-sans text-sm whitespace-pre-wrap select-text" tabIndex={0} aria-label="Letter">
        {letter.body}
      </pre>
      <div className="flex flex-wrap gap-3">
        <a href={mailto(to, letter)} className="btn-main grow">
          Open in email
        </a>
        <button type="button" onClick={copy} className="btn grow">
          Copy letter
        </button>
      </div>
      <p role="status" className="text-sm text-soft">
        {copied}
      </p>
    </div>
  );
}

type Props = { c: Case; profile: Profile; now: string; onChange: (c: Case) => void; onDelete: () => void };

export function CaseView({ c, profile, now, onChange, onDelete }: Props) {
  const [asking, setAsking] = useState(false);
  const s = statusOf(c, now);
  const missing = !profile.name || !profile.phone || !profile.email || !profile.address || !c.account;
  const hours = KINDS[c.kind].refundHours;
  const rows: [string, string][] = [
    ["Account number", c.account],
    ["What failed", KINDS[c.kind].label],
    ["Day it happened", niceDate(c.date)],
    ["Reference", c.reference],
    ["Paid to", c.other],
    ["Told the bank", c.reported && niceDate(c.reported)],
    ["Tracking number", c.tracking],
  ];

  return (
    <div className="space-y-8">
      <section className="space-y-4">
        <div>
          <p className="text-soft">{c.bank}</p>
          <p className="text-4xl font-bold tabular-nums">{naira(c.kobo)}</p>
        </div>
        <DayStrip s={s} tracked={Boolean(c.tracking)} />
        <div>
          <h1 className={`text-2xl font-bold ${s.step === "escalate" ? "text-due" : s.step === "refunded" ? "text-done" : ""}`}>{headline(s)}</h1>
          <p className="mt-1">{advice(c, s)}</p>
        </div>
        {s.step === "report" && (
          <button type="button" className="btn-main w-full" onClick={() => onChange({ ...c, reported: now })}>
            I told my bank today
          </button>
        )}
        {s.step === "wait" && (
          <div className="flex flex-wrap gap-3">
            <a className="btn-main grow" href={googleCalendar(c)} target="_blank" rel="noreferrer">
              Remind me in Google Calendar
            </a>
            <button type="button" className="btn grow" onClick={() => download("refundam-reminder.ics", ics(c), "text/calendar")}>
              Other calendar
            </button>
          </div>
        )}
      </section>

      {s.step === "escalate" && (
        <section>
          <h2 className="mb-2 text-xl font-bold">Letter to the CBN</h2>
          <Letter
            to={CBN_EMAIL}
            letter={cbnLetter(c, profile, now)}
            missing={missing}
            note={`This goes to ${CBN_EMAIL}. Attach your debit alert or statement, and proof that you told your bank. Never include your PIN or password.`}
          />
        </section>
      )}

      {(s.step === "report" || s.step === "wait") && (
        <section>
          <h2 className="mb-2 text-xl font-bold">Letter to your bank</h2>
          <Letter
            to=""
            letter={bankLetter(c, profile, now)}
            missing={missing}
            note="Use the support email in your bank's app or on its website. Never include your PIN or password."
          />
        </section>
      )}

      <section>
        <h2 className="mb-2 text-xl font-bold">Case details</h2>
        <dl className="divide-y divide-line border-y border-line">
          {rows.map(([label, value]) => (
            <div key={label} className="flex justify-between gap-4 py-3">
              <dt className="text-soft">{label}</dt>
              <dd className="text-right font-semibold break-words [overflow-wrap:anywhere]">{value || "Not added"}</dd>
            </div>
          ))}
        </dl>
        {hours && (
          <p className="mt-3 text-sm text-soft">
            In June 2020 the CBN told banks to settle this type of failed payment within {hours} hours.{" "}
            <a className="underline" href="https://www.cbn.gov.ng/Out/2020/CCD/Press%20Release%20on%20Payment%20Channels.pdf" target="_blank" rel="noreferrer">
              Read the CBN notice
            </a>
          </p>
        )}
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap gap-3">
          {s.step === "refunded" ? (
            <button type="button" className="btn grow" onClick={() => onChange({ ...c, refunded: "" })}>
              Reopen case
            </button>
          ) : (
            <button type="button" className="btn grow" onClick={() => onChange({ ...c, refunded: now })}>
              I got my money back
            </button>
          )}
          <a href={`#edit/${c.id}`} className="btn grow">
            Edit case
          </a>
          <button type="button" className="btn grow text-due" aria-expanded={asking} onClick={() => setAsking(!asking)}>
            Delete case
          </button>
        </div>
        {asking && (
          <div className="rounded-lg border border-due p-4">
            <p>Delete this case? You cannot undo this.</p>
            <div className="mt-3 flex gap-3">
              <button type="button" className="btn text-due" onClick={onDelete}>
                Yes, delete
              </button>
              <button type="button" className="btn" onClick={() => setAsking(false)}>
                Keep it
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
