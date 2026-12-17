import { useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "./ui";

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

/** Monday-first weekday headers */
const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

const pad = (n: number) => String(n).padStart(2, "0");

/** Parse "YYYY-MM-DD" as a LOCAL date (new Date(iso) would parse it as UTC) */
function parseISODate(iso: string | null | undefined): Date | null {
  const m = iso?.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return isNaN(d.getTime()) ? null : d;
}

/** Local YYYY-MM-DD of a Date */
export function isoOf(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export interface DatePickerProps {
  /** Selected date as YYYY-MM-DD ("" = none selected) */
  value: string;
  onChange: (iso: string) => void;
  /** Earliest selectable date (YYYY-MM-DD) */
  min?: string;
  /** Latest selectable date (YYYY-MM-DD) */
  max?: string;
  disabled?: boolean;
  placeholder?: string;
  className?: string;
}

/**
 * Reusable custom date picker: a trigger button plus a month-calendar popover.
 * No external date library — the value is a plain local "YYYY-MM-DD" string.
 */
export const DatePicker = ({
  value,
  onChange,
  min,
  max,
  disabled = false,
  placeholder = "Select date",
  className = "",
}: DatePickerProps) => {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const selected = parseISODate(value);

  // Month currently shown in the calendar grid
  const [view, setView] = useState(() => {
    const base = selected ?? new Date();
    return new Date(base.getFullYear(), base.getMonth(), 1);
  });

  // Re-center the visible month on the selected date whenever the popover opens
  useEffect(() => {
    if (open) {
      const base = selected ?? new Date();
      setView(new Date(base.getFullYear(), base.getMonth(), 1));
    }
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  // Close on outside click / Escape
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  /** 6 rows x 7 cols of days covering the visible month (Monday-first) */
  const cells = useMemo(() => {
    const first = new Date(view.getFullYear(), view.getMonth(), 1);
    const lead = (first.getDay() + 6) % 7; // days before Monday
    const out: Array<{ iso: string; day: number; inMonth: boolean }> = [];
    for (let i = 0; i < 42; i++) {
      const d = new Date(first.getFullYear(), first.getMonth(), 1 - lead + i);
      out.push({
        iso: isoOf(d),
        day: d.getDate(),
        inMonth: d.getMonth() === view.getMonth(),
      });
    }
    return out;
  }, [view]);

  const stepMonth = (delta: number) =>
    setView(new Date(view.getFullYear(), view.getMonth() + delta, 1));

  const canGoPrev = !min || isoOf(new Date(view.getFullYear(), view.getMonth() + 1, 0)) > min;
  const canGoNext = !max || isoOf(view) < max;

  const todayIso = isoOf(new Date());
  const showToday = (!min || todayIso >= min) && (!max || todayIso <= max);

  const display = selected
    ? `${MONTHS[selected.getMonth()].slice(0, 3)} ${selected.getDate()}, ${selected.getFullYear()}`
    : "";

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      {/* Trigger */}
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((o) => !o)}
        className={`flex w-full items-center justify-between gap-2 rounded-xl border bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-zinc-400 focus:ring-2 focus:ring-zinc-100 ${
          disabled
            ? "cursor-not-allowed border-zinc-100 text-zinc-300"
            : "border-zinc-200 text-zinc-900 hover:border-zinc-300"
        }`}
        aria-haspopup="dialog"
        aria-expanded={open}
      >
        <span className={display ? "" : "text-zinc-400"}>{display || placeholder}</span>
        <Icon name="fa-calendar" className={`text-xs ${open ? "text-zinc-700" : "text-zinc-400"}`} />
      </button>

      {/* Calendar popover */}
      {open && (
        <div
          role="dialog"
          aria-label="Choose date"
          className="absolute left-0 top-full z-50 mt-1.5 w-72 rounded-2xl border border-zinc-200 bg-white p-3 shadow-xl"
        >
          {/* Month header */}
          <div className="mb-2 flex items-center justify-between">
            <button
              type="button"
              onClick={() => stepMonth(-1)}
              disabled={!canGoPrev}
              className="flex h-7 w-7 items-center justify-center rounded-lg text-zinc-500 transition hover:bg-zinc-100 disabled:opacity-30"
              aria-label="Previous month"
            >
              <Icon name="fa-chevron-left" className="text-xs" />
            </button>
            <span className="text-sm font-semibold text-zinc-900">
              {MONTHS[view.getMonth()]} {view.getFullYear()}
            </span>
            <button
              type="button"
              onClick={() => stepMonth(1)}
              disabled={!canGoNext}
              className="flex h-7 w-7 items-center justify-center rounded-lg text-zinc-500 transition hover:bg-zinc-100 disabled:opacity-30"
              aria-label="Next month"
            >
              <Icon name="fa-chevron-right" className="text-xs" />
            </button>
          </div>

          {/* Weekday header */}
          <div className="grid grid-cols-7 gap-0.5">
            {WEEKDAYS.map((w) => (
              <div
                key={w}
                className="flex h-6 items-center justify-center text-[10px] font-bold uppercase tracking-wider text-zinc-400"
              >
                {w}
              </div>
            ))}

            {/* Day grid */}
            {cells.map((c) => {
              const isSelected = c.iso === value;
              const isToday = c.iso === todayIso;
              const outOfRange = (min && c.iso < min) || (max && c.iso > max);
              return (
                <button
                  key={c.iso}
                  type="button"
                  disabled={!!outOfRange}
                  onClick={() => {
                    onChange(c.iso);
                    setOpen(false);
                  }}
                  className={`flex h-8 w-full items-center justify-center rounded-lg text-sm transition ${
                    isSelected
                      ? "bg-zinc-900 font-semibold text-white"
                      : outOfRange
                        ? "cursor-not-allowed text-zinc-300"
                        : c.inMonth
                          ? "text-zinc-700 hover:bg-zinc-100"
                          : "text-zinc-300 hover:bg-zinc-50"
                  } ${isToday && !isSelected ? "ring-1 ring-inset ring-zinc-300" : ""}`}
                >
                  {c.day}
                </button>
              );
            })}
          </div>

          {/* Today shortcut */}
          {showToday && (
            <button
              type="button"
              onClick={() => {
                onChange(todayIso);
                setOpen(false);
              }}
              className="mt-2 w-full rounded-lg border border-zinc-200 py-1.5 text-xs font-semibold text-zinc-600 transition hover:bg-zinc-50"
            >
              Today
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export default DatePicker;
