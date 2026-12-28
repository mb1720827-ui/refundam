import { describe, expect, it } from "vitest";
import {
  EMPTY_PROFILE,
  addDays,
  bankLetter,
  cbnLetter,
  googleCalendar,
  ics,
  isDate,
  mailto,
  naira,
  parseAmount,
  statusOf,
  today,
  validate,
  type Case,
} from "./case";
import { EMPTY, merge, parseData } from "./store";

const base: Case = {
  id: "a1",
  bank: "GTBank",
  account: "0123456789",
  kind: "transfer",
  kobo: 2_500_050,
  date: "2026-12-10",
  reference: "REF123",
  other: "Ada, Access Bank",
  reported: "2026-12-14",
  tracking: "TRK9",
  refunded: "",
};
const profile = { name: "Ada Obi", phone: "0800", email: "ada@example.com", address: "1 Road, Ibadan" };

describe("amounts and dates", () => {
  it("reads amounts people type", () => {
    expect(parseAmount("₦25,000.50")).toBe(2_500_050);
    expect(parseAmount("1000")).toBe(100_000);
    for (const bad of ["", "0", "-5", "abc", "1.234", "1e5"]) expect(parseAmount(bad)).toBeNull();
  });
  it("formats naira", () => {
    expect(naira(2_500_050)).toBe("₦25,000.50");
    expect(naira(100_000)).toBe("₦1,000");
  });
  it("crosses months and years", () => expect(addDays("2026-12-28", 14)).toBe("2027-01-11"));
  it("rejects impossible dates", () => expect([isDate("2026-02-30"), isDate("2028-02-29"), isDate("x")]).toEqual([false, true, false]));
  it("uses the local day", () => expect(today(new Date(2026, 0, 5, 0, 30))).toBe("2026-01-05"));
});

describe("statusOf", () => {
  it("asks for a bank report first", () => expect(statusOf({ ...base, reported: "" }, "2026-12-28").step).toBe("report"));
  it("waits until two weeks have passed", () => {
    expect(statusOf(base, "2026-12-27")).toEqual({ step: "wait", days: 1, on: "2026-12-28", day: 13 });
    expect(statusOf(base, "2026-12-28")).toMatchObject({ step: "escalate", why: "two-weeks" });
  });
  it("allows early escalation without a tracking number", () => {
    const c = { ...base, tracking: " " };
    expect(statusOf(c, "2026-12-16")).toMatchObject({ step: "wait", days: 1 });
    expect(statusOf(c, "2026-12-17")).toMatchObject({ step: "escalate", why: "no-tracking" });
  });
  it("stops once refunded", () => expect(statusOf({ ...base, refunded: "2026-12-20" }, "2027-01-20").step).toBe("refunded"));
});

describe("validate", () => {
  it("accepts a good case", () => expect(validate(base, "2026-12-28")).toEqual({}));
  it("catches wrong dates", () => {
    expect(validate({ ...base, date: "2027-01-01" }, "2026-12-28").date).toBeTruthy();
    expect(validate({ ...base, reported: "2026-12-01" }, "2026-12-28").reported).toBeTruthy();
    expect(validate({ ...base, reported: "" }, "2026-12-28").reported).toBeTruthy();
  });
});

describe("letters", () => {
  it("gives the CBN everything it asks for", () => {
    const { body } = cbnLetter(base, profile, "2026-12-28");
    for (const need of ["Ada Obi", "1 Road, Ibadan", "0800", "ada@example.com", "GTBank", "0123456789", "10 December 2026", "₦25,000.50", "14 December 2026", "TRK9", "REF123"])
      expect(body).toContain(need);
  });
  it("says when there is no tracking number", () => {
    const { body } = cbnLetter({ ...base, tracking: "" }, profile, "2026-12-18");
    expect(body).toContain("has not given me a tracking number");
  });
  it("only quotes a refund limit where the CBN set one", () => {
    expect(bankLetter(base, profile, "2026-12-28").body).not.toContain("hours");
    expect(bankLetter({ ...base, kind: "pos" }, profile, "2026-12-28").body).toContain("72 hours");
  });
  it("marks missing details instead of leaving gaps", () => expect(bankLetter(base, EMPTY_PROFILE, "2026-12-28").body).toContain("[Your name]"));
  it("survives special characters in email links", () => {
    const url = new URL(mailto("x@y.z", { subject: "A & B", body: "1\n2 + 3" }));
    expect(url.searchParams.get("subject")).toBe("A & B");
    expect(url.href).toContain("1%0D%0A2%20%2B%203");
  });
});

describe("reminders", () => {
  it("makes a valid calendar file", () => {
    const file = ics({ ...base, bank: "A, B; C" });
    expect(file).toContain("DTSTART;VALUE=DATE:20261228\r\n");
    expect(file).toContain("SUMMARY:Check A\\, B\\; C refund");
  });
  it("keeps the amount and reference out of calendars", () => {
    for (const out of [ics(base), decodeURIComponent(googleCalendar(base))]) expect(out).not.toMatch(/25,000|REF123|TRK9/);
  });
});

describe("saved data", () => {
  it("round-trips", () => expect(parseData(JSON.stringify({ cases: [base], profile }))).toEqual({ cases: [base], profile }));
  it("rejects damaged data instead of dropping cases", () => {
    for (const bad of ["{", "null", "{}", '{"cases":[{}]}', JSON.stringify({ cases: [base, { ...base, kobo: 1.5 }] }), JSON.stringify({ cases: [{ ...base, kind: "toString" }] })])
      expect(() => parseData(bad)).toThrow();
  });
  it("restoring keeps cases that are not in the backup", () => {
    const now = { ...EMPTY, cases: [{ ...base, id: "new" }, { ...base, bank: "Old" }] };
    expect(merge(now, { ...EMPTY, cases: [base] }).cases.map((c) => [c.id, c.bank])).toEqual([["a1", "GTBank"], ["new", "GTBank"]]);
  });
});
