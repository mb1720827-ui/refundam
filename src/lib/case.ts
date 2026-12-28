export const KINDS = {
  transfer: { label: "Bank transfer", refundHours: null },
  pos: { label: "POS or web payment", refundHours: 72 },
  atmOther: { label: "ATM of another bank", refundHours: 48 },
  atmOwn: { label: "My own bank's ATM", refundHours: 24 },
} as const;

export type Kind = keyof typeof KINDS;

export type Case = {
  id: string;
  bank: string;
  /** The debited account. It belongs to the case because people use more than one bank. */
  account: string;
  kind: Kind;
  /** Whole kobo, so amounts never pick up rounding errors. */
  kobo: number;
  /** All dates are YYYY-MM-DD, or "" when it has not happened yet. */
  date: string;
  reference: string;
  other: string;
  reported: string;
  tracking: string;
  refunded: string;
};

export type Profile = { name: string; phone: string; email: string; address: string };

export const EMPTY_PROFILE: Profile = { name: "", phone: "", email: "", address: "" };

export const CBN_EMAIL = "cpd@cbn.gov.ng";
/** CBN: "allow 2 weeks", or sooner if there is no acknowledgement in 3 days or no tracking number. */
export const WAIT_DAYS = 14;
export const ACK_DAYS = 3;

const DAY = 86_400_000;

/** Today on the user's own calendar. */
export function today(now = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function isDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(value);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

export function addDays(date: string, days: number): string {
  return new Date(Date.parse(date) + days * DAY).toISOString().slice(0, 10);
}

export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(to) - Date.parse(from)) / DAY);
}

export function niceDate(date: string): string {
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(date),
  );
}

export function naira(kobo: number): string {
  const whole = kobo % 100 === 0;
  return `₦${(kobo / 100).toLocaleString("en-NG", { minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: 2 })}`;
}

/** "25,000.50" to kobo, or null when it is not a usable amount. */
export function parseAmount(text: string): number | null {
  const clean = text.replace(/[₦,\s]/g, "");
  if (!/^\d{1,10}(\.\d{1,2})?$/.test(clean)) return null;
  const kobo = Math.round(Number(clean) * 100);
  return kobo > 0 ? kobo : null;
}

export type Errors = Partial<Record<keyof Case, string>>;

export function validate(c: Case, now: string): Errors {
  const e: Errors = {};
  if (!c.bank.trim()) e.bank = "Enter your bank's name.";
  if (!(c.kobo > 0)) e.kobo = "Enter the amount in naira, like 25,000.";
  if (!isDate(c.date)) e.date = "Choose the day it happened.";
  else if (c.date > now) e.date = "This date is in the future.";
  if (c.reported) {
    if (!isDate(c.reported)) e.reported = "Choose the day you told the bank.";
    else if (c.reported > now) e.reported = "This date is in the future.";
    else if (isDate(c.date) && c.reported < c.date) e.reported = "This is before the transaction happened.";
  } else if (c.tracking.trim()) {
    e.reported = "Add the day you told the bank.";
  }
  return e;
}

export type Status =
  | { step: "refunded" }
  | { step: "report" }
  /** `days` left until `on`, when the case can go to the CBN. */
  | { step: "wait"; days: number; on: string; day: number }
  | { step: "escalate"; why: "no-tracking" | "two-weeks"; day: number };

export function statusOf(c: Case, now: string): Status {
  if (c.refunded) return { step: "refunded" };
  if (!c.reported) return { step: "report" };
  const day = daysBetween(c.reported, now);
  if (day >= WAIT_DAYS) return { step: "escalate", why: "two-weeks", day };
  if (!c.tracking.trim() && day >= ACK_DAYS) return { step: "escalate", why: "no-tracking", day };
  const on = escalateOn(c);
  return { step: "wait", days: daysBetween(now, on), on, day };
}

export function escalateOn(c: Case): string {
  return addDays(c.reported, c.tracking.trim() ? WAIT_DAYS : ACK_DAYS);
}

const line = (label: string, value: string) => (value.trim() ? `${label}: ${value.trim()}\n` : "");

function facts(c: Case): string {
  return (
    line("Bank", c.bank) +
    line("Account number", c.account) +
    line("Type", KINDS[c.kind].label) +
    line("Amount", naira(c.kobo)) +
    line("Date of transaction", niceDate(c.date)) +
    line("Transaction reference", c.reference) +
    line("Sent to", c.other)
  );
}

function signature(p: Profile): string {
  const lines = [p.name || "[Your name]", p.address || "[Your address]", p.phone || "[Your phone number]", p.email || "[Your email]"];
  return `Yours faithfully,\n\n${lines.join("\n")}`;
}

export function bankLetter(c: Case, p: Profile, now: string): { subject: string; body: string } {
  const hours = KINDS[c.kind].refundHours;
  const limit = hours
    ? `\nThe Central Bank of Nigeria's press release of 1 June 2020 sets a limit of ${hours} hours for this type of refund.\n`
    : "";
  return {
    subject: `Failed transaction of ${naira(c.kobo)} on ${niceDate(c.date)}`,
    body: `${niceDate(now)}

The Customer Care Manager
${c.bank}

Dear Sir or Madam,

My account was debited, but the transaction failed and my money has not been returned.

${facts(c)}${limit}
Please return the money, and send me a tracking number for this complaint.

${signature(p)}`,
  };
}

export function cbnLetter(c: Case, p: Profile, now: string): { subject: string; body: string } {
  const day = daysBetween(c.reported, now);
  const reason = c.tracking.trim()
    ? `The bank gave me tracking number ${c.tracking.trim()}. ${day} days later, my money has not been returned.`
    : `${day} days later, the bank has not given me a tracking number, and my money has not been returned.`;
  return {
    subject: `Complaint against ${c.bank}: failed transaction of ${naira(c.kobo)}`,
    body: `${niceDate(now)}

The Director
Consumer Protection Department
Central Bank of Nigeria
Central Business District, Garki, Abuja

Dear Sir or Madam,

COMPLAINT AGAINST ${c.bank.trim().toUpperCase()}

My account was debited, but the transaction failed.

${facts(c)}
I reported this to the bank on ${niceDate(c.reported)}. ${reason}

Amount claimed: ${naira(c.kobo)}

Please help me get this money back. I have attached proof of the debit and of my complaint to the bank.

${signature(p)}`,
  };
}

export function mailto(to: string, letter: { subject: string; body: string }): string {
  // Mail apps need CRLF line breaks and %20, not "+", for spaces.
  const q = (s: string) => encodeURIComponent(s.replace(/\n/g, "\r\n"));
  return `mailto:${to}?subject=${q(letter.subject)}&body=${q(letter.body)}`;
}

/** Calendar text stays free of amounts and references, because calendars are often shared. */
export function reminder(c: Case) {
  const on = escalateOn(c);
  return {
    on,
    end: addDays(on, 1),
    title: `Check ${c.bank.trim()} refund`,
    text: "If the money is not back, open RefundAm and send the CBN letter.",
  };
}

export function googleCalendar(c: Case): string {
  const r = reminder(c);
  const d = (s: string) => s.replaceAll("-", "");
  const q = new URLSearchParams({ action: "TEMPLATE", text: r.title, dates: `${d(r.on)}/${d(r.end)}`, details: r.text });
  return `https://calendar.google.com/calendar/render?${q}`;
}

export function ics(c: Case, now = new Date()): string {
  const r = reminder(c);
  const d = (s: string) => s.replaceAll("-", "");
  const esc = (s: string) => s.replace(/[\\;,]/g, "\\$&").replace(/\r?\n/g, "\\n");
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//RefundAm//EN",
    "BEGIN:VEVENT",
    `UID:${c.id}@refundam`,
    `DTSTAMP:${now.toISOString().replace(/[-:]|\.\d+/g, "")}`,
    `DTSTART;VALUE=DATE:${d(r.on)}`,
    `DTEND;VALUE=DATE:${d(r.end)}`,
    `SUMMARY:${esc(r.title)}`,
    `DESCRIPTION:${esc(r.text)}`,
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    `DESCRIPTION:${esc(r.title)}`,
    "TRIGGER:PT9H",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}
