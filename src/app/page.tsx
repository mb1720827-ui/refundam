"use client";

import { useEffect, useSyncExternalStore } from "react";
import { naira, statusOf, today, type Case } from "@/lib/case";
import { save, useStore } from "@/lib/store";
import { CaseForm } from "./case-form";
import { CaseView, DayStrip, headline } from "./case-view";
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

const go = (hash: string) => {
  window.location.hash = hash;
};

function Home({ cases, now }: { cases: Case[]; now: string }) {
  if (cases.length === 0)
    return (
      <div className="space-y-6">
        <h1 className="text-4xl leading-tight font-bold text-balance">Debited, but the transfer failed? Get your money back.</h1>
        <p className="text-lg">
          Add the payment here. RefundAm counts the days your bank has, then writes your complaint to the Central Bank of Nigeria (CBN) if the
          bank does not pay.
        </p>
        <a href="#new" className="btn-main w-full">
          Add a failed payment
        </a>
        <p className="text-soft">No account needed. Your bank details stay on this device. You send every letter yourself.</p>
      </div>
    );

  const open = cases.filter((c) => !c.refunded);
  const order = { escalate: 0, report: 1, wait: 2, refunded: 3 };
  const sorted = cases
    .map((c) => ({ c, s: statusOf(c, now) }))
    .sort((a, b) => order[a.s.step] - order[b.s.step] || a.c.date.localeCompare(b.c.date));
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-soft">Money still owed to you</h1>
        <p className="text-5xl font-bold tabular-nums">{naira(open.reduce((sum, c) => sum + c.kobo, 0))}</p>
      </div>
      <a href="#new" className="btn-main w-full">
        Add a failed payment
      </a>
      <ul className="space-y-3">
        {sorted.map(({ c, s }) => (
          <li key={c.id}>
            <a href={`#case/${c.id}`} className="block space-y-3 rounded-lg border border-line bg-card p-4">
              <span className="flex justify-between gap-4 text-lg font-bold">
                <span className="min-w-0 [overflow-wrap:anywhere]">{c.bank}</span>
                <span className="tabular-nums">{naira(c.kobo)}</span>
              </span>
              <DayStrip s={s} tracked={Boolean(c.tracking)} />
              <span className={`block ${s.step === "escalate" ? "font-semibold text-due" : s.step === "refunded" ? "text-done" : "text-soft"}`}>
                {headline(s)}
              </span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function Page() {
  const { data, problem } = useStore();
  const hash = useSyncExternalStore(onHash, () => window.location.hash.slice(1), () => null);
  const now = useSyncExternalStore(onVisible, () => today(), () => "");
  const [view, id] = (hash ?? "").split("/");
  const current = data.cases.find((c) => c.id === id);

  useEffect(() => window.scrollTo(0, 0), [hash]);

  const put = (c: Case) => save({ ...data, cases: current ? data.cases.map((x) => (x.id === c.id ? c : x)) : [c, ...data.cases] });

  function screen() {
    if (hash === null) return null;
    if (view === "new") return <CaseForm now={now} back="#" onSave={(c) => put(c) && go(`case/${c.id}`)} />;
    if (view === "details") return <Details data={data} now={now} />;
    if (view === "edit" && current)
      return <CaseForm key={id} initial={current} now={now} back={`#case/${id}`} onSave={(c) => put(c) && go(`case/${c.id}`)} />;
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
          <h1 className="text-2xl font-bold">This case is not on this device</h1>
          <p>It may have been deleted, or saved in another browser.</p>
          <a href="#" className="btn">
            See your cases
          </a>
        </div>
      );
    return <Home cases={data.cases} now={now} />;
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-xl flex-col px-4">
      <header className="flex items-center justify-between py-4">
        <a href="#" className="flex min-h-11 items-center text-xl font-bold">
          RefundAm
        </a>
        <a href="#details" className="flex min-h-11 items-center underline underline-offset-4">
          Your details
        </a>
      </header>
      <main className="grow py-4">
        {problem && (
          <p role="alert" className="mb-6 rounded-lg border border-due p-4 font-semibold text-due">
            {problem}
          </p>
        )}
        {screen()}
      </main>
      <footer className="border-t border-line py-6 text-sm text-soft">
        RefundAm is not a bank and is not part of the CBN. Rules come from the{" "}
        <a className="underline" href="https://www.cbn.gov.ng/FinInc/FinLit/LodgeComplaint.html" target="_blank" rel="noreferrer">
          CBN complaint guide
        </a>
        , checked on 28 December 2026.
      </footer>
    </div>
  );
}
