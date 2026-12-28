"use client";

import { useState, type FormEvent } from "react";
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
import { Calendar } from "./calendar";
import { download } from "./download";

export function headline(s: Status): string {
  if (s.step === "refunded") return "Your money is back";
  if (s.step === "report") return "Tell your bank today";
  if (s.step === "wait") return `${s.days} ${s.days === 1 ? "day" : "days"} until you can go to the CBN`;
  return "You can go to the CBN now";
}

function advice(c: Case, s: Status): string {
  if (s.step === "refunded") return `You marked this as paid back on ${niceDate(c.refunded)}.`;
  if (s.step === "report") return "Send them the letter on this page, or call them. Ask for a tracking number.";
  if (s.step === "wait")
    return c.tracking
      ? `If ${c.bank} has not paid you by ${niceDate(s.on)}, send the CBN letter.`
      : `${c.bank} must give you a tracking number. If you do not have one by ${niceDate(s.on)}, you can go to the CBN early.`;
  return s.why === "two-weeks"
    ? `${c.bank} has had two weeks. Send the letter on this page to the CBN.`
    : `${c.bank} has not given you a tracking number after 3 days. Send the letter on this page to the CBN.`;
}

function TrackingForm({ onAdd }: { onAdd: (tracking: string) => void }) {
  const [error, setError] = useState(false);
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = String(new FormData(event.currentTarget).get("tracking") ?? "").trim();
    if (value) onAdd(value);
    else setError(true);
  }
  return (
    <form onSubmit={submit} noValidate>
      <label htmlFor="tracking" className="font-semibold">
        Got a tracking number?
      </label>
      <div className="mt-1.5 flex gap-2">
        <input
          id="tracking"
          name="tracking"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={200}
          aria-invalid={error}
          aria-describedby={error ? "tracking-note" : undefined}
          className="min-h-12 w-full min-w-0 rounded-lg bg-white px-3 text-base text-[#101b3b]"
        />
        <button className="btn shrink-0">Add it</button>
      </div>
      {error && (
        <p id="tracking-note" className="mt-1.5 text-sm font-semibold">
          Type the number the bank gave you.
        </p>
      )}
    </form>
  );
}

type LetterProps = { title: string; to: string; letter: { subject: string; body: string }; note: string; missing: boolean; editHref: string };

function Letter({ title, to, letter, note, missing, editHref }: LetterProps) {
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
    <section className="space-y-4">
      <h2 className="display text-2xl">{title}</h2>
      <p>{note}</p>
      {missing && (
        <p className="rounded-lg border-2 border-alert p-4">
          <strong className="text-alert">Details are missing from this letter.</strong> Fill in{" "}
          <a href="#details" className="link">
            your details
          </a>{" "}
          and the{" "}
          <a href={editHref} className="link">
            account number
          </a>{" "}
          before you send it.
        </p>
      )}
      <div className="flex flex-wrap gap-3">
        <a href={mailto(to, letter)} className="btn-main grow">
          Open in email
        </a>
        <button type="button" onClick={copy} className="btn grow">
          Copy letter
        </button>
      </div>
      <p role="status" className="text-sm text-good empty:hidden">
        {copied}
      </p>
      <div className="rounded-sm border border-line bg-sheet px-5 py-6 text-[0.9375rem] leading-relaxed [overflow-wrap:anywhere] whitespace-pre-wrap">
        {letter.body}
      </div>
    </section>
  );
}

type Props = { c: Case; profile: Profile; now: string; onChange: (c: Case) => void; onDelete: () => void };

export function CaseView({ c, profile, now, onChange, onDelete }: Props) {
  const [asking, setAsking] = useState(false);
  const s = statusOf(c, now);
  const missing = !profile.name || !profile.phone || !profile.email || !profile.address || !c.account;
  const hours = KINDS[c.kind].refundHours;
  const untracked = s.step === "wait" ? !c.tracking : s.step === "escalate" && s.why === "no-tracking";
  const editHref = `#edit/${c.id}`;
  const rows: [string, string][] = [
    ["Type", KINDS[c.kind].label],
    ["Day it happened", niceDate(c.date)],
    ["Account number", c.account],
    ["Reference", c.reference],
    ["Paid to", c.other],
    ["Told the bank", c.reported && niceDate(c.reported)],
    ["Tracking number", c.tracking],
  ];

  return (
    <div className="grid gap-10 lg:grid-cols-2 lg:gap-14">
      <div className="space-y-8 lg:self-start">
        <section className={`state state-${s.step} -mx-4 space-y-6 px-4 py-7 sm:mx-0 sm:rounded-2xl sm:px-7`}>
          <p className="flex flex-wrap items-baseline justify-between gap-x-4 text-lg">
            <span className="min-w-0 [overflow-wrap:anywhere]">{c.bank}</span>
            <span className="font-bold tabular-nums">{naira(c.kobo)}</span>
          </p>
          <div>
            <h1 className="display text-4xl sm:text-5xl">{headline(s)}</h1>
            <p className="mt-3 text-lg [overflow-wrap:anywhere]">{advice(c, s)}</p>
          </div>
          {(s.step === "wait" || s.step === "escalate") && (
            <Calendar from={c.reported} total={untracked ? ACK_DAYS : WAIT_DAYS} now={now} />
          )}
          {s.step === "report" && (
            <button type="button" className="btn-main w-full" onClick={() => onChange({ ...c, reported: now })}>
              I told my bank today
            </button>
          )}
          {untracked && <TrackingForm onAdd={(tracking) => onChange({ ...c, tracking })} />}
          {s.step === "wait" && (
            <div className="flex flex-wrap gap-3">
              <a className="btn-main grow" href={googleCalendar(c)} target="_blank" rel="noreferrer">
                Remind me in Google Calendar
              </a>
              <button type="button" className="btn grow" onClick={() => download("refundam-reminder.ics", ics(c), "text/calendar")}>
                Use another calendar
              </button>
            </div>
          )}
        </section>

        {s.step === "refunded" ? (
          <button type="button" className="btn w-full" onClick={() => onChange({ ...c, refunded: "" })}>
            Reopen case
          </button>
        ) : (
          <button type="button" className="btn w-full" onClick={() => onChange({ ...c, refunded: now })}>
            I got my money back
          </button>
        )}
      </div>

      <div className="space-y-12">
        {s.step === "escalate" && (
          <Letter
            title="Your letter to the CBN"
            to={CBN_EMAIL}
            letter={cbnLetter(c, profile, now)}
            missing={missing}
            editHref={editHref}
            note={`Send it to ${CBN_EMAIL}. Attach your debit alert or statement, and proof that you told your bank. Never include your PIN or password.`}
          />
        )}
        {(s.step === "report" || s.step === "wait") && (
          <Letter
            title="Your letter to the bank"
            to=""
            letter={bankLetter(c, profile, now)}
            missing={missing}
            editHref={editHref}
            note="Send it to the support email in your bank's app or on its website. Never include your PIN or password."
          />
        )}

        <section>
          <h2 className="display text-2xl">Case details</h2>
          <dl className="mt-3 divide-y divide-line">
            {rows.map(([label, value]) => (
              <div key={label} className="flex justify-between gap-6 py-3">
                <dt className="shrink-0 text-soft">{label}</dt>
                <dd className={`min-w-0 text-right [overflow-wrap:anywhere] ${value ? "font-semibold" : "text-soft"}`}>{value || "Not added"}</dd>
              </div>
            ))}
          </dl>
          {hours && (
            <p className="mt-3 text-soft">
              In June 2020 the CBN told banks to settle this type of failed payment within {hours} hours.{" "}
              <a className="link" href="https://www.cbn.gov.ng/Out/2020/CCD/Press%20Release%20on%20Payment%20Channels.pdf" target="_blank" rel="noreferrer">
                Read the CBN notice
              </a>
            </p>
          )}
          <div className="mt-5 flex flex-wrap gap-3">
            <a href={editHref} className="btn grow">
              Edit case
            </a>
            <button type="button" className="btn grow text-alert" aria-expanded={asking} onClick={() => setAsking(!asking)}>
              Delete case
            </button>
          </div>
          {asking && (
            <div className="mt-4 space-y-3 rounded-lg border-2 border-alert p-4">
              <p className="font-semibold">Delete this case for good? You cannot undo this.</p>
              <div className="flex gap-3">
                <button type="button" className="btn text-alert" onClick={onDelete}>
                  Delete it
                </button>
                <button type="button" className="btn" onClick={() => setAsking(false)}>
                  Keep it
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
