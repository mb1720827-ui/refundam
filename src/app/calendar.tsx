import { addDays, daysBetween, niceDate } from "@/lib/case";

const weekday = new Intl.DateTimeFormat("en-GB", { weekday: "short", timeZone: "UTC" });

/** The days the bank has, as a real calendar. Two weeks fill exactly two rows. */
export function Calendar({ from, total, now }: { from: string; total: number; now: string }) {
  const passed = Math.min(Math.max(daysBetween(from, now), 0), total);
  const dates = Array.from({ length: total }, (_, i) => addDays(from, i));
  return (
    <div
      role="img"
      aria-label={`The bank's ${total} days start on ${niceDate(from)}. ${passed} of ${total} have passed.`}
      className="grid grid-cols-7 gap-1.5 text-center"
    >
      {dates.slice(0, 7).map((d) => (
        <span key={d} className="text-sm">
          {weekday.format(new Date(d))}
        </span>
      ))}
      {/* Keeps the dates on their own row when there are fewer than seven. */}
      {total < 7 && <span style={{ gridColumn: `span ${7 - total}` }} />}
      {dates.map((d, i) => (
        <span
          key={`day-${d}`}
          className={`relative flex h-11 items-center justify-center rounded-md text-lg font-bold tabular-nums ${
            d === now ? "bg-(--on-panel) text-(--panel)" : "border border-current"
          }`}
        >
          {Number(d.slice(8))}
          {i < passed && (
            <svg aria-hidden="true" viewBox="0 0 40 40" preserveAspectRatio="none" className="absolute inset-0 size-full">
              <path
                d="M5 34 35 6"
                pathLength={1}
                fill="none"
                stroke="currentColor"
                strokeWidth={3}
                strokeLinecap="round"
                className="strike"
                style={{ "--i": i } as React.CSSProperties}
              />
            </svg>
          )}
        </span>
      ))}
    </div>
  );
}
