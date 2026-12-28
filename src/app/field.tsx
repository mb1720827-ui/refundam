import type { InputHTMLAttributes } from "react";

type Props = InputHTMLAttributes<HTMLInputElement> & { name: string; label: string; optional?: boolean; hint?: string; error?: string };

export function Field({ name, label, optional, hint, error, ...input }: Props) {
  const note = error ?? hint;
  return (
    <div>
      <label htmlFor={name} className="font-semibold">
        {label} {optional && <span className="font-normal text-soft">(optional)</span>}
      </label>
      <input
        id={name}
        name={name}
        className="field"
        aria-invalid={Boolean(error)}
        aria-describedby={note ? `${name}-note` : undefined}
        {...input}
      />
      {note && (
        <p id={`${name}-note`} className={`mt-1.5 text-sm ${error ? "font-semibold text-alert" : "text-soft"}`}>
          {note}
        </p>
      )}
    </div>
  );
}
