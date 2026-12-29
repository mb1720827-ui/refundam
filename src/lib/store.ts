import { useSyncExternalStore } from "react";
import { EMPTY_PROFILE, KINDS, isDate, type Case, type Profile } from "./case";

export type Data = { cases: Case[]; profile: Profile };

const KEY = "refundam:v1";
export const EMPTY: Data = { cases: [], profile: EMPTY_PROFILE };

const text = (v: unknown) => (typeof v === "string" ? v.slice(0, 500) : "");

function readCase(v: unknown): Case | null {
  if (typeof v !== "object" || v === null) return null;
  const c = v as Record<string, unknown>;
  const optionalDate = (d: unknown) => d === "" || isDate(d);
  if (typeof c.id !== "string" || !c.id || !text(c.bank).trim() || !isDate(c.date)) return null;
  if (typeof c.kind !== "string" || !Object.hasOwn(KINDS, c.kind)) return null;
  if (typeof c.kobo !== "number" || !Number.isSafeInteger(c.kobo) || c.kobo <= 0) return null;
  if (!optionalDate(c.reported) || !optionalDate(c.refunded)) return null;
  return {
    id: c.id,
    bank: text(c.bank),
    account: text(c.account),
    kind: c.kind as Case["kind"],
    kobo: c.kobo,
    date: c.date,
    reference: text(c.reference),
    other: text(c.other),
    reported: c.reported as string,
    tracking: text(c.tracking),
    refunded: c.refunded as string,
  };
}

/** Reads saved data or a backup file. Throws when any of it is unusable, so nothing is dropped silently. */
export function parseData(json: string): Data {
  const raw = JSON.parse(json);
  if (typeof raw !== "object" || raw === null || !Array.isArray(raw.cases)) throw new Error("Not a RefundAm backup");
  const cases = raw.cases.map(readCase);
  if (cases.includes(null)) throw new Error("A case in this file is damaged");
  const p = (raw.profile ?? {}) as Record<string, unknown>;
  return {
    cases,
    profile: {
      name: text(p.name),
      phone: text(p.phone),
      email: text(p.email),
      address: text(p.address),
    },
  };
}

/** A restored backup adds its cases to the ones already here. The backup wins when both have the same case. */
export function merge(current: Data, backup: Data): Data {
  const ids = new Set(backup.cases.map((c) => c.id));
  const hasProfile = Object.values(backup.profile).some(Boolean);
  return {
    cases: [...backup.cases, ...current.cases.filter((c) => !ids.has(c.id))],
    profile: hasProfile ? backup.profile : current.profile,
  };
}

type Snapshot = { data: Data; problem: string };

let snapshot: Snapshot | null = null;
const SERVER: Snapshot = { data: EMPTY, problem: "" };
const listeners = new Set<() => void>();

function load(): Snapshot {
  let raw: string | null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    return { data: EMPTY, problem: "This browser is blocking storage, so nothing can be saved here." };
  }
  if (!raw) return { data: EMPTY, problem: "" };
  try {
    return { data: parseData(raw), problem: "" };
  } catch {
    // Keep the unreadable copy, because the next save would overwrite it.
    try {
      localStorage.setItem(`${KEY}:damaged`, raw);
    } catch {}
    return { data: EMPTY, problem: "Your saved cases could not be read. Restore a backup from Your details." };
  }
}

const read = () => (snapshot ??= load());

/** Returns false when the browser refused to save. */
export function save(data: Data): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    snapshot = { data: read().data, problem: "That was not saved. The browser's storage is full or blocked." };
    listeners.forEach((l) => l());
    return false;
  }
  snapshot = { data, problem: "" };
  listeners.forEach((l) => l());
  return true;
}

function subscribe(listener: () => void) {
  const onStorage = (e: StorageEvent) => {
    if (e.key !== KEY && e.key !== null) return;
    snapshot = null;
    listener();
  };
  listeners.add(listener);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

const DRAFT = "refundam:draft";

/** The half-filled new case. It lasts until the tab closes, so a reload or a trip to the bank app does not lose it. */
export function loadDraft(): Record<string, string> {
  try {
    const raw = JSON.parse(sessionStorage.getItem(DRAFT) ?? "{}");
    return Object.fromEntries(Object.entries(raw ?? {}).map(([k, v]) => [k, text(v)]));
  } catch {
    return {};
  }
}

export function saveDraft(fields: Record<string, string>) {
  try {
    sessionStorage.setItem(DRAFT, JSON.stringify(fields));
  } catch {}
}

export function clearDraft() {
  try {
    sessionStorage.removeItem(DRAFT);
  } catch {}
}

export const useStore = () => useSyncExternalStore(subscribe, read, () => SERVER);
