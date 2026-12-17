import { useCallback, useEffect, useMemo, useState } from "react";
import DriverHeader from "./DriverHeader";
import { Badge, Card, Icon } from "../../../components/common/ui";
import { useAuth } from "../../../hooks/useAuth";
import dtrService from "../../../services/dtr.service";
import { isoOf } from "../../../components/common/DatePicker";

/* -------------------------------------------------------------------------- */
/* Constants — same rules as the admin timesheet (admin.timesheet.service.ts) */
/* -------------------------------------------------------------------------- */

/** Hours worked per day before overtime kicks in */
const STANDARD_HOURS = 8;

const DAY_NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

/** One punch as returned by GET /api/dtr/punches?date=… */
type Punch = {
  id: string;
  label: string;
  iso: string;
  withinSite: boolean;
  /** TIME OUT inserted by an admin override (no selfie/GPS) */
  adminInserted?: boolean;
  /** Review queue state: 'approved' | 'rejected' | null (pending) */
  reviewStatus?: string | null;
};

/** A completed TIME IN → TIME OUT stint on one day. */
type Stint = {
  tin: Date;
  tout: Date | null;
  hours: number;
  inProgress: boolean;
  adminClosed: boolean;
  reviewStatus: string | null;
};

/** One day's worked record. */
type DayRecord = {
  date: string;
  dayName: string;
  stints: Stint[];
  hours: number; // regular (up to 8h)
  overtime: number;
  inProgress: boolean;
  flagged: boolean; // off-site punch not yet approved
};

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

const pad = (n: number): string => String(n).padStart(2, "0");

/** Monday of the week containing `d`, as YYYY-MM-DD. */
const mondayOf = (d: Date): string => {
  const date = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const dow = (date.getDay() + 6) % 7; // 0 = Monday
  date.setDate(date.getDate() - dow);
  return isoOf(date);
};

const addDays = (iso: string, n: number): string => {
  const d = new Date(`${iso}T00:00:00`);
  d.setDate(d.getDate() + n);
  return isoOf(d);
};

/** "Mon, Dec 15" */
const dayLabel = (iso: string): string =>
  new Date(`${iso}T00:00:00`).toLocaleDateString([], {
    weekday: "short",
    month: "short",
    day: "numeric",
  });

/** "Dec 15 – Dec 21" */
const rangeLabel = (startIso: string, endIso: string): string => {
  const f = (iso: string) =>
    new Date(`${iso}T00:00:00`).toLocaleDateString([], {
      month: "short",
      day: "numeric",
    });
  return `${f(startIso)} – ${f(endIso)}`;
};

/** "8.0" hours, one decimal like the prototype card. */
const fmtH = (h: number): string => (Math.round(h * 10) / 10).toFixed(1);

/** "7h 30m" */
const fmtHM = (h: number): string => {
  const mins = Math.max(0, Math.floor(h * 60));
  return `${Math.floor(mins / 60)}h ${pad(mins % 60)}m`;
};

/** "08:05 AM" */
const fmtClock = (d: Date): string =>
  d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

/**
 * Pair a day's punches into stints the same way the admin timesheet does:
 * each TIME IN opens a stint and owns the BREAK OUT/BREAK IN/TIME OUT that
 * follow it until the next TIME IN (split shifts produce several stints).
 */
function buildDay(date: string, punches: Punch[]): DayRecord {
  const stints: Stint[] = [];
  let tin: Punch | null = null;
  let tout: Punch | null = null;
  let bout: Punch | null = null;
  let bin: Punch | null = null;

  const closeStint = () => {
    if (!tin) return;
    let hours = 0;
    if (tout) {
      let worked = (new Date(tout.iso).getTime() - new Date(tin.iso).getTime()) / 3_600_000;
      if (bout && bin) {
        worked = Math.max(
          0,
          worked - (new Date(bin.iso).getTime() - new Date(bout.iso).getTime()) / 3_600_000,
        );
      }
      hours = Math.max(0, worked);
    }
    stints.push({
      tin: new Date(tin.iso),
      tout: tout ? new Date(tout.iso) : null,
      hours,
      inProgress: !tout,
      adminClosed: !!tout?.adminInserted,
      reviewStatus: tout?.reviewStatus ?? null,
    });
    tin = null;
    tout = null;
    bout = null;
    bin = null;
  };

  for (const p of punches) {
    if (p.label === "TIME IN") {
      closeStint();
      tin = p;
    } else if (!tin) {
      continue; // punch before any TIME IN — ignore
    } else if (p.label === "TIME OUT") {
      tout = p;
      closeStint();
    } else if (p.label === "BREAK OUT") {
      bout = p;
    } else if (p.label === "BREAK IN") {
      bin = p;
    }
  }
  closeStint(); // flush an open (in-progress) stint

  // Overtime applies on the combined daily total, like the admin timesheet
  const totalWorked = stints.reduce((s, st) => s + st.hours, 0);
  const overtime = Math.max(0, totalWorked - STANDARD_HOURS);
  const flagged = punches.some(
    (p) => p.withinSite === false && p.reviewStatus !== "approved",
  );

  return {
    date,
    dayName: DAY_NAMES[(new Date(`${date}T00:00:00`).getDay() + 6) % 7],
    stints,
    hours: totalWorked - overtime,
    overtime,
    inProgress: stints.some((st) => st.inProgress),
    flagged,
  };
}

/* -------------------------------------------------------------------------- */
/* Page                                                                       */
/* -------------------------------------------------------------------------- */

export default function DriverWeeklyDTRPage() {
  const { user } = useAuth();
  const [weekStart, setWeekStart] = useState<string>(() => mondayOf(new Date()));
  const [days, setDays] = useState<DayRecord[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const weekEnd = useMemo(() => addDays(weekStart, 6), [weekStart]);
  const weekDates = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)),
    [weekStart],
  );

  const currentWeekStart = mondayOf(new Date());
  const isCurrentWeek = weekStart === currentWeekStart;
  // Drivers work the present: block paging forward past this week
  const canGoNext = weekStart < currentWeekStart;

  const load = useCallback(async () => {
    if (!user?.id) return;
    setLoading(true);
    setError(null);
    try {
      // One fetch per day — GET /api/dtr/punches?date=… is per work_date.
      // Promise.all keeps it fast; a failed day fails the week (caught below).
      const perDay = await Promise.all(
        weekDates.map((date) => dtrService.getPunches(date)),
      );
      setDays(
        weekDates.map((date, i) =>
          buildDay(
            date,
            perDay[i].map((p) => ({
              id: p.id,
              label: p.label,
              iso: p.iso,
              withinSite: p.withinSite,
              adminInserted: p.adminInserted,
              reviewStatus: p.reviewStatus,
            })),
          ),
        ),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load DTR");
    } finally {
      setLoading(false);
    }
  }, [user?.id, weekDates]);

  useEffect(() => {
    void load();
  }, [load]);

  const totals = useMemo(() => {
    const list = days ?? [];
    return {
      regular: list.reduce((s, d) => s + d.hours, 0),
      overtime: list.reduce((s, d) => s + d.overtime, 0),
    };
  }, [days]);

  const totalHours = totals.regular + totals.overtime;

  return (
    <>
      <DriverHeader title="Weekly DTR" subtitle={rangeLabel(weekStart, weekEnd)} />
      <main className="mx-auto max-w-md space-y-5 p-4 pb-24">
        {/* Week navigation */}
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => setWeekStart((w) => addDays(w, -7))}
            aria-label="Previous week"
            className="grid h-9 w-9 place-items-center rounded-full border border-zinc-200 bg-white text-zinc-500 transition hover:bg-zinc-50"
          >
            <Icon name="fa-chevron-left" className="text-xs" />
          </button>
          <button
            type="button"
            onClick={load}
            disabled={loading}
            className="text-sm font-semibold text-zinc-500 transition hover:text-zinc-700 disabled:opacity-50"
          >
            {loading ? "Loading…" : isCurrentWeek ? "This week" : "Back to today"}
          </button>
          <button
            type="button"
            onClick={() => setWeekStart((w) => addDays(w, 7))}
            disabled={!canGoNext}
            aria-label="Next week"
            className="grid h-9 w-9 place-items-center rounded-full border border-zinc-200 bg-white text-zinc-500 transition hover:bg-zinc-50 disabled:opacity-40"
          >
            <Icon name="fa-chevron-right" className="text-xs" />
          </button>
        </div>

        {error && (
          <Card className="border-rose-200 bg-rose-50 p-5">
            <p className="text-sm font-medium text-rose-700">{error}</p>
            <button
              type="button"
              onClick={load}
              className="mt-3 rounded-xl border border-rose-300 bg-white px-4 py-2 text-sm font-semibold text-rose-700 transition hover:bg-rose-50"
            >
              Try again
            </button>
          </Card>
        )}

        {!error && days === null && (
          <Card className="bg-zinc-900 p-6 text-white">
            <div className="h-3 w-24 animate-pulse rounded bg-white/10" />
            <div className="mono mt-2 h-10 w-28 animate-pulse rounded bg-white/10" />
            <div className="mt-5 grid grid-cols-2 gap-3">
              <div className="h-16 animate-pulse rounded-2xl bg-white/10" />
              <div className="h-16 animate-pulse rounded-2xl bg-white/10" />
            </div>
          </Card>
        )}

        {!error && days !== null && (
          <>
            {/* Totals card */}
            <Card className="bg-zinc-900 p-6 text-white">
              <div className="text-xs uppercase tracking-widest text-zinc-400">
                Total Hours
              </div>
              <div className="mono mt-2 text-4xl font-semibold">{fmtH(totalHours)}</div>
              <div className="mt-5 grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-white/10 p-3">
                  <div className="text-xs text-zinc-400">Regular</div>
                  <div className="mono mt-1 text-xl">{fmtH(totals.regular)}</div>
                </div>
                <div className="rounded-2xl bg-white/10 p-3">
                  <div className="text-xs text-zinc-400">Overtime</div>
                  <div className="mono mt-1 text-xl">{fmtH(totals.overtime)}</div>
                </div>
              </div>
            </Card>

            {/* Daily log */}
            <Card className="p-5">
              <h2 className="mb-4 font-bold">Daily Log</h2>
              {days.every((d) => d.stints.length === 0) ? (
                <div className="py-8 text-center">
                  <Icon name="fa-calendar-week" className="text-3xl text-zinc-300" />
                  <p className="mt-3 text-sm text-zinc-400">
                    No punches recorded this week
                  </p>
                </div>
              ) : (
                days.map((d) => {
                  const worked = d.hours + d.overtime;
                  return (
                    <div
                      key={d.date}
                      className="border-t border-zinc-100 py-4 first:border-0"
                    >
                      <div className="flex items-center justify-between">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold">{d.dayName}</span>
                            <span className="text-xs text-zinc-400">
                              {dayLabel(d.date)}
                            </span>
                            {d.flagged && (
                              <Badge tone="amber">
                                <Icon name="fa-flag" className="mr-1 text-[9px]" />
                                Flagged
                              </Badge>
                            )}
                          </div>
                          {/* Stint detail: time range per split shift */}
                          {d.stints.length > 0 ? (
                            <div className="mt-1 space-y-0.5">
                              {d.stints.map((st, i) => (
                                <div
                                  key={i}
                                  className="flex flex-wrap items-center gap-1.5 text-xs text-zinc-400"
                                >
                                  <span className="mono">
                                    {fmtClock(st.tin)} –{" "}
                                    {st.tout ? fmtClock(st.tout) : "…"}
                                  </span>
                                  {st.inProgress && (
                                    <Badge tone="blue">On shift</Badge>
                                  )}
                                  {st.adminClosed && (
                                    <span
                                      title="Your TIME OUT was recorded by an admin — no selfie or GPS"
                                      className="cursor-help rounded-full bg-violet-50 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-violet-700"
                                    >
                                      Admin
                                    </span>
                                  )}
                                  {st.reviewStatus === "approved" && (
                                    <span className="rounded-full bg-emerald-50 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-emerald-700">
                                      Approved
                                    </span>
                                  )}
                                  {st.reviewStatus === "rejected" && (
                                    <span className="rounded-full bg-rose-50 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-rose-700">
                                      Rejected
                                    </span>
                                  )}
                                </div>
                              ))}
                            </div>
                          ) : (
                            <div className="mt-1 text-xs text-zinc-300">No record</div>
                          )}
                        </div>
                        <div className="text-right">
                          <div className="mono font-semibold">
                            {d.stints.length > 0 ? `${fmtHM(worked)}` : "—"}
                          </div>
                          {d.overtime > 0 && (
                            <div className="text-[10px] font-semibold uppercase tracking-wider text-amber-600">
                              +{fmtHM(d.overtime)} OT
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </Card>

            {/* Footnote: how the numbers break down */}
            <p className="px-2 text-center text-[11px] leading-relaxed text-zinc-400">
              Regular hours are the first 8 per day; the rest count as overtime.
              A TIME OUT closed by an admin is marked{" "}
              <span className="font-semibold text-violet-600">Admin</span>. Flagged
              punches are waiting for admin review.
            </p>
          </>
        )}
      </main>
    </>
  );
}
