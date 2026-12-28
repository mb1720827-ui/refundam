"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import type { Profile } from "@/lib/case";
import { merge, parseData, save, type Data } from "@/lib/store";
import { download } from "./download";
import { Field } from "./field";

export function Details({ data, now }: { data: Data; now: string }) {
  const [message, setMessage] = useState("");
  const [restored, setRestored] = useState("");
  const p = data.profile;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const get = (name: keyof Profile) => String(form.get(name) ?? "").trim();
    const profile = { name: get("name"), phone: get("phone"), email: get("email"), address: get("address") };
    setMessage(save({ ...data, profile }) ? "Details saved." : "");
  }

  async function restore(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    try {
      const backup = parseData(await file.text());
      if (save(merge(data, backup))) setRestored(`Backup restored. Cases in the file: ${backup.cases.length}.`);
    } catch {
      setRestored("That file is not a RefundAm backup, or it is damaged. Nothing was changed.");
    }
    input.value = "";
  }

  return (
    <div className="space-y-12">
      {/* The key refills the form after a backup changes the saved details. */}
      <form key={JSON.stringify(p)} onSubmit={submit} className="space-y-6">
        <div>
          <h1 className="display text-4xl">Your details</h1>
          <p className="mt-3">These go into your letters. The CBN asks for all of them. They stay on this device.</p>
        </div>
        <Field name="name" label="Full name" autoComplete="name" maxLength={200} defaultValue={p.name} />
        <Field name="phone" label="Phone number" type="tel" autoComplete="tel" maxLength={50} defaultValue={p.phone} />
        <Field name="email" label="Email" type="email" autoComplete="email" maxLength={200} defaultValue={p.email} />
        <Field name="address" label="Home address" autoComplete="street-address" maxLength={300} defaultValue={p.address} />
        <button className="btn-main w-full">Save details</button>
      </form>
      <p role="status" className="-mt-8 font-semibold text-good empty:hidden">
        {message}
      </p>

      <section className="space-y-4">
        <h2 className="display text-2xl">Keep a backup</h2>
        <p>Clearing your browser deletes your cases. Save a backup file to keep them or move to another phone. It contains your details, so keep it private.</p>
        <div className="flex flex-wrap gap-3">
          <button type="button" className="btn grow" onClick={() => download(`refundam-backup-${now}.json`, JSON.stringify(data, null, 2), "application/json")}>
            Save backup
          </button>
          <label className="btn grow cursor-pointer has-focus-visible:outline-3 has-focus-visible:outline-offset-3 has-focus-visible:outline-action">
            Restore backup
            <input type="file" accept="application/json,.json" className="sr-only" onChange={restore} />
          </label>
        </div>
        <p role="status" className="font-semibold empty:hidden">{restored}</p>
      </section>
    </div>
  );
}
