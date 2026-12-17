import { useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "./ui";

const pad = (n: number) => String(n).padStart(2, "0");

/** Parse "HH:MM" (24h) → {hour, minute}; returns null on invalid input */
function parseHHMM(v: string | null | undefined): { hour: number; minute: number } | null {
  const m = v?.match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return null;
  const hour = Number(m[1]);
  const minute = Number(m[2]);
  if (hour > 23 || minute > 59) return null;
  return { hour, minute };
}

/** Convert 24h hour to 12h hour (0 → 12, 13 → 1, …) */
const to12 = (h: number) => (h % 12 === 0 ? 12 : h % 12);

/** Clock part of a 12h label for a 24h "HH:MM" string, e.g. "18:30" → "6:30" */
const label12 = (hhmm: string): string => {
  const p = parseHHMM(hhmm);
  return p ? `${to12(p.hour)}:${pad(p.minute)}` : hhmm;
};

/** AM/PM for a 24h "HH:MM" string */
const meridiemOf = (hhmm: string): "AM" | "PM" => {
  const p = parseHHMM(hhmm);
  return p && p.hour < 12 ? "AM" : "PM";
};

/** One free-typed reading of the user's input */
interface TypedTime {
  hour: number; // 24h hour of the first candidate
  minute: number;
  /** All 24h "HH:MM" readings of the input, chronologically (AM first) */
  candidates: string[];
  /** True when no AM/PM was typed and both readings exist */
  ambiguous: boolean;
}

/**
 * Parse free-typed time text into 24h readings. Accepts "6", "6:30", "630",
 * "1830", "6p", "6 pm", "12am", "6:05PM"… Returns null when the text can't
 * be a real clock time.
 */
function parseTimeInput(raw: string): TypedTime | null {
  const s = raw.trim().toLowerCase().replace(/[\s.]/g, "");
  if (!s) return null;

  let meridiem: "am" | "pm" | null = null;
  let rest = s;
  const ampm = rest.match(/(am|pm)$/);
  if (ampm) {
    meridiem = ampm[1] as "am" | "pm";
    rest = rest.slice(0, -2);
  } else if (/[ap]$/.test(rest)) {
    meridiem = rest.endsWith("a") ? "am" : "pm";
    rest = rest.slice(0, -1);
  }

  let hour: number;
  let minute = 0;
  const hm = rest.match(/^(\d{1,2}):(\d{1,2})$/);
  const hOnly = rest.match(/^(\d{1,2})$/);
  const compact = rest.match(/^(\d{3,4})$/);
  if (hm) {
    hour = Number(hm[1]);
    // "6:3" → 6:30 while the user is still typing
    minute = Number(hm[2]) * (hm[2].length === 1 ? 10 : 1);
  } else if (hOnly) {
    hour = Number(hOnly[1]);
  } else if (compact) {
    minute = Number(rest.slice(-2));
    hour = Number(rest.slice(0, -2));
  } else {
    return null;
  }

  // Reject unrealistic times ("7:75", "25", "0pm"…)
  if (minute > 59 || hour > 23) return null;
  if (meridiem && (hour === 0 || hour > 12)) return null;

  if (meridiem) {
    const h24 =
      meridiem === "am"
        ? hour === 12
          ? 0
          : hour
        : hour === 12
          ? 12
          : hour + 12;
    return { hour: h24, minute, candidates: [`${pad(h24)}:${pad(minute)}`], ambiguous: false };
  }
  if (hour === 0) {
    // "0:30" can only be 12:30 AM
    return { hour: 0, minute, candidates: [`00:${pad(minute)}`], ambiguous: false };
  }
  if (hour < 12) {
    return {
      hour,
      minute,
      candidates: [`${pad(hour)}:${pad(minute)}`, `${pad(hour + 12)}:${pad(minute)}`],
      ambiguous: true,
    };
  }
  if (hour === 12) {
    return {
      hour: 12,
      minute,
      candidates: [`12:${pad(minute)}`, `00:${pad(minute)}`],
      ambiguous: true,
    };
  }
  // 13–23: already unambiguous 24h input
  return { hour, minute, candidates: [`${pad(hour)}:${pad(minute)}`], ambiguous: false };
}

export interface TimePickerProps {
  /** Selected time as 24h "HH:MM" ("" = none selected) */
  value: string;
  onChange: (hhmm: string) => void;
  /** Earliest selectable time (24h "HH:MM") */
  min?: string;
  /** Latest selectable time (24h "HH:MM") */
  max?: string;
  /** Extra veto per option — e.g. "would land in the future" */
  isDisabled?: (hhmm: string) => boolean;
  /** Drop unusable options from the list entirely instead of showing them grayed out */
  hideDisabled?: boolean;
  /** Step between minutes in the list (default 5) */
  step?: number;
  disabled?: boolean;
  placeholder?: string;
  className?: string;
}

/**
 * Reusable custom time picker: a trigger button plus a popover with a
 * type-in box (validated, with suggestions) over a scrollable 12h list.
 * No external library — the value is a plain 24h "HH:MM" string.
 */
export const TimePicker = ({
  value,
  onChange,
  min,
  max,
  isDisabled,
  hideDisabled = false,
  step = 5,
  disabled = false,
  placeholder = "Select time",
  className = "",
}: TimePickerProps) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const rootRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const parsed = parseHHMM(value);
  const typed = query.trim() ? parseTimeInput(query) : null;
  const queryInvalid = query.trim() !== "" && !typed;

  /** All selectable options at `step`-minute intervals, in ascending order */
  const options = useMemo(() => {
    const list: string[] = [];
    for (let h = 0; h < 24; h++) {
      for (let m = 0; m < 60; m += step) {
        list.push(`${pad(h)}:${pad(m)}`);
      }
    }
    return list;
  }, [step]);

  const isOptDisabled = (opt: string) =>
    !!(min && opt < min) || !!(max && opt > max) || !!isDisabled?.(opt);

  /** Rows shown while typing: the typed hour block(s) + exact non-step matches.
   *  With hideDisabled, unusable rows are removed and disabled exact matches
   *  are kept as an explanatory row rather than silently vanishing. */
  const listRows = (() => {
    if (!typed) return options.map((v) => ({ v, exact: false }));
    const hours = new Set(typed.candidates.map((c) => Number(c.slice(0, 2))));
    const inHours = options
      .filter((v) => hours.has(Number(v.slice(0, 2))))
      .map((v) => ({ v, exact: false }));
    const extras = typed.candidates
      .filter((c) => !options.includes(c))
      .map((v) => ({ v, exact: true }));
    const rows = [...extras, ...inHours];
    return hideDisabled ? rows.filter((r) => !isOptDisabled(r.v) || r.exact) : rows;
  })();

  /** All options, usable ones first when hiding; empty string when none usable */
  const visibleEmpty =
    hideDisabled && !typed && !options.some((o) => !isOptDisabled(o));

  const commit = (hhmm: string) => {
    onChange(hhmm);
    setOpen(false);
  };

  /** Enter: commit the typed time — the first reading that is actually allowed */
  const commitTyped = () => {
    if (!typed) return;
    const allowed = typed.candidates.find((c) => !isOptDisabled(c));
    if (allowed) commit(allowed);
  };

  // On open: clear the type-in box and align the list to the selection
  useEffect(() => {
    if (!open) return;
    setQuery("");
    const firstEnabled = options.find((o) => !isOptDisabled(o));
    const target = parsed ? value : firstEnabled || min || "08:00";
    const el = listRef.current?.querySelector<HTMLElement>(`[data-value="${target}"]`);
    if (el && listRef.current) {
      listRef.current.scrollTop = Math.max(0, el.offsetTop - listRef.current.clientHeight / 2);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // While typing: jump the list to the typed time's hour block
  useEffect(() => {
    if (!open || !typed) return;
    const el =
      listRef.current?.querySelector<HTMLElement>(`[data-value="${typed.candidates[0]}"]`) ??
      listRef.current?.querySelector<HTMLElement>(`[data-hour="${typed.hour}"]`);
    if (el && listRef.current) {
      listRef.current.scrollTop = Math.max(0, el.offsetTop - listRef.current.clientHeight / 2);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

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

  /** 12h display label, e.g. "1:05 PM" */
  const display = parsed
    ? `${to12(parsed.hour)}:${pad(parsed.minute)} ${parsed.hour < 12 ? "AM" : "PM"}`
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
        <span className={`font-mono ${display ? "" : "text-zinc-400"}`}>
          {display || placeholder}
        </span>
        <Icon name="fa-clock" className={`text-xs ${open ? "text-zinc-700" : "text-zinc-400"}`} />
      </button>

      {/* Popover: type-in box + suggestions + full list */}
      {open && (
        <div
          role="dialog"
          aria-label="Choose time"
          className="absolute left-0 top-full z-50 mt-1.5 w-44 rounded-2xl border border-zinc-200 bg-white p-1.5 shadow-xl"
        >
          {/* Type-in box */}
          <div className="mb-1 border-b border-zinc-100 pb-1.5">
            <div className="flex items-center gap-2 rounded-lg border border-zinc-200 px-2.5 py-1.5 focus-within:border-zinc-400">
              <Icon name="fa-keyboard" className="text-[10px] text-zinc-400" />
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    commitTyped();
                  }
                }}
                placeholder="e.g. 6:45 or 645p"
                className="w-full bg-transparent font-mono text-sm outline-none placeholder:font-sans placeholder:text-zinc-400"
                aria-label="Type a time, e.g. 6:45 or 645p"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className="text-zinc-400 hover:text-zinc-600"
                  aria-label="Clear typed time"
                >
                  <Icon name="fa-times" className="text-xs" />
                </button>
              )}
            </div>
            {queryInvalid && (
              <p className="px-1 pt-1 text-[10px] font-semibold text-rose-600">
                Not a real time — try 6:45, 645 or 645p
              </p>
            )}
            {typed && !typed.candidates.some((c) => !isOptDisabled(c)) && (
              <p className="px-1 pt-1 text-[10px] font-semibold text-amber-600">
                That time isn't available here — pick from the list
              </p>
            )}
            {typed?.ambiguous && (
              <p className="px-1 pt-1 text-[10px] text-zinc-400">
                {label12(typed.candidates[0])} or {label12(typed.candidates[1])}{" "}
                {meridiemOf(typed.candidates[1])} — ↵ picks the first available
              </p>
            )}
          </div>

          <div ref={listRef} className="max-h-56 overflow-y-auto">
            {visibleEmpty && (
              <p className="px-3 py-6 text-center text-xs text-zinc-400">
                No times are available here
              </p>
            )}
            {listRows.map(({ v: opt, exact }) => {
              const outOfRange = isOptDisabled(opt);
              if (hideDisabled && outOfRange && !exact) return null;
              const isSelected = opt === value;
              const isCandidate = typed?.candidates.includes(opt) ?? false;
              return (
                <button
                  key={exact ? `exact-${opt}` : opt}
                  type="button"
                  data-value={opt}
                  data-hour={Number(opt.slice(0, 2))}
                  disabled={outOfRange}
                  onClick={() => commit(opt)}
                  title={exact ? "Exact time — press Enter or click" : undefined}
                  className={`flex w-full items-center justify-between rounded-lg px-3 py-1.5 font-mono text-sm transition ${
                    isSelected
                      ? "bg-zinc-900 font-semibold text-white"
                      : outOfRange
                        ? "cursor-not-allowed text-zinc-300"
                        : isCandidate
                          ? "bg-zinc-100 font-semibold text-zinc-900 hover:bg-zinc-200"
                          : "text-zinc-700 hover:bg-zinc-100"
                  }`}
                >
                  <span>
                    {label12(opt)}
                    {exact && (
                      <span className="ml-1 font-sans text-[9px] text-zinc-400">exact</span>
                    )}
                  </span>
                  <span className="text-[10px] font-bold uppercase tracking-wider opacity-70">
                    {meridiemOf(opt)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default TimePicker;
