"use client";

import { useEffect, useSyncExternalStore, type ReactNode } from "react";
import { WAIT_DAYS, addDays, naira, statusOf, today, type Case } from "@/lib/case";
import { clearDraft, save, useStore } from "@/lib/store";
import { Calendar } from "./calendar";
import { CaseForm } from "./case-form";
import { CaseView, headline } from "./case-view";
import { Details } from "./details";

function onHash(l: () => void) {
  window.addEventListener("hashchange", l);
  return () => window.removeEventListener("hashchange", l);
}

/** Rechecks the date when the user comes back to a tab left open overnight. */
function onVisible(l: () => void) {
  document.addEventListener("visibilitychange", l);
  return () => document.removeEventListener("visibilitychange", l);
}

const Narrow = ({ children }: { children: ReactNode }) => <div className="mx-auto max-w-xl">{children}</div>;

const go = (hash: string) => {
  window.location.hash = hash;
};

function Home({ cases, now }: { cases: Case[]; now: string }) {
  if (cases.length === 0)
    return (
      <div className="grid gap-10 lg:grid-cols-2 lg:items-center lg:gap-14">
        <div className="space-y-6">
          <h1 className="display text-5xl sm:text-6xl">Debited, but the transfer failed?</h1>
          <p className="text-lg">
            Your bank has two weeks to fix it. RefundAm counts the days, then writes your complaint to the Central Bank of Nigeria (CBN) if they
            do not pay.
          </p>
          <a href="#new" className="btn-main w-full sm:w-auto sm:px-8">
            Add a failed payment
          </a>
          <p className="text-soft">No account needed. Your bank details stay on this device, and you send every letter yourself.</p>
        </div>
        <figure className="state state-wait -mx-4 space-y-5 px-4 py-7 sm:mx-0 sm:rounded-2xl sm:px-7">
          <Calendar from={addDays(now, -9)} total={WAIT_DAYS} now={now} />
          <figcaption className="text-lg">Example: you told the bank 9 days ago. In 5 days, you can go to the CBN.</figcaption>
        </figure>
      </div>
    );

  const order = { escalate: 0, report: 1, wait: 2, refunded: 3 };
  const sorted = cases
    .map((c) => ({ c, s: statusOf(c, now) }))
    .sort((a, b) => order[a.s.step] - order[b.s.step] || a.c.date.localeCompare(b.c.date));
  const owed = cases.reduce((sum, c) => (c.refunded ? sum : sum + c.kobo), 0);
  return (
    <div className="mx-auto max-w-xl space-y-8">
      <h1 className="display text-4xl [overflow-wrap:anywhere] sm:text-5xl">
        {owed ? `Your banks owe you ${naira(owed)}` : "All your money is back"}
      </h1>
      <ul className="space-y-3">
        {sorted.map(({ c, s }) => (
          <li key={c.id}>
            <a
              href={`#case/${c.id}`}
              className={`block rounded-xl px-4 py-4 ${s.step === "escalate" ? "state state-escalate" : "border border-line bg-sheet"}`}
            >
              <span className="flex flex-wrap items-baseline justify-between gap-x-4">
                <span className="min-w-0 text-lg font-bold [overflow-wrap:anywhere]">{c.bank}</span>
                <span className="text-lg font-bold tabular-nums">{naira(c.kobo)}</span>
              </span>
              <span className={`mt-1 block ${s.step === "refunded" ? "text-good" : s.step === "escalate" ? "" : "text-soft"}`}>{headline(s)}</span>
            </a>
          </li>
        ))}
      </ul>
      <a href="#new" className="btn-main w-full">
        Add a failed payment
      </a>
    </div>
  );
}

export default function Page() {
  const { data, problem } = useStore();
  const hash = useSyncExternalStore(onHash, () => window.location.hash.slice(1), () => null);
  const now = useSyncExternalStore(onVisible, () => today(), () => "");
  const [view, id] = (hash ?? "").split("/");
  const current = data.cases.find((c) => c.id === id);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [hash]);

  const put = (c: Case) => save({ ...data, cases: current ? data.cases.map((x) => (x.id === c.id ? c : x)) : [c, ...data.cases] });

  function saveNew(c: Case) {
    if (!put(c)) return;
    clearDraft();
    go(`case/${c.id}`);
  }

  function screen() {
    if (hash === null) return null;
    if (view === "new")
      return (
        <Narrow>
          <CaseForm now={now} back="#" onSave={saveNew} />
        </Narrow>
      );
    if (view === "details")
      return (
        <Narrow>
          <Details data={data} now={now} />
        </Narrow>
      );
    if (view === "edit" && current)
      return (
        <Narrow>
          <CaseForm key={id} initial={current} now={now} back={`#case/${id}`} onSave={(c) => put(c) && go(`case/${c.id}`)} />
        </Narrow>
      );
    if (view === "case" && current)
      return (
        <CaseView
          key={id}
          c={current}
          profile={data.profile}
          now={now}
          onChange={put}
          onDelete={() => save({ ...data, cases: data.cases.filter((c) => c.id !== id) }) && go("")}
        />
      );
    if (view === "case" || view === "edit")
      return (
        <div className="space-y-4">
          <h1 className="display text-4xl">This case is not on this device</h1>
          <p>It may have been deleted, or saved in another browser.</p>
          <a href="#" className="btn">
            See your cases
          </a>
        </div>
      );
    return <Home cases={data.cases} now={now} />;
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-5xl flex-col px-4 pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] sm:px-6">
      <header className="flex flex-wrap items-center justify-between gap-x-4 py-3">
        <a href="#" className="display flex min-h-11 items-center text-2xl">
          RefundAm
        </a>
        <nav className="flex flex-wrap gap-x-5 whitespace-nowrap">
          {view && data.cases.length > 0 && (
            <a href="#" className="link flex min-h-11 items-center">
              Cases
            </a>
          )}
          <a href="#details" aria-current={view === "details" ? "page" : undefined} className="link flex min-h-11 items-center">
            Your details
          </a>
        </nav>
      </header>
      <main className="grow pt-3 pb-14 sm:pt-8">
        {problem && (
          <p role="alert" className="mb-6 rounded-lg border-2 border-alert p-4 font-semibold text-alert">
            {problem}
          </p>
        )}
        {screen()}
      </main>
      <footer className="py-6 text-sm text-soft">
        RefundAm is not a bank and is not part of the CBN. Rules come from the{" "}
        <a className="link" href="https://www.cbn.gov.ng/FinInc/FinLit/LodgeComplaint.html" target="_blank" rel="noreferrer">
          CBN complaint guide
        </a>
        , checked on 28 December 2026.
      </footer>
    </div>
  );
}
