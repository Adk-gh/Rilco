import { useCallback, useEffect, useMemo, useState } from "react";
import PageShell from "../../../components/common/PageShell";
import { Badge, Button, Card, Icon } from "../../../components/common/ui";
import { useAuth } from "../../../hooks/useAuth";
import dtrService from "../../../services/dtr.service";
import {
  addDays,
  dayLabel,
  fmtClock,
  fmtH,
  fmtHM,
  loadWeekDays,
  mondayOf,
  type WeeklyDayRecord,
} from "../../../utils/dtrWeekly";

/* -------------------------------------------------------------------------- */
/* EmployeeWeeklyDTRPage - Shared weekly DTR for office/warehouse/safety      */
/* Separate from the driver's page (DriverWeeklyDTRPage); same numbers,       */
/* computed by the shared utils/dtrWeekly.ts (matches the admin timesheet).   */
/* Page title/description render in the sticky Header from navigation.ts.     */
/* -------------------------------------------------------------------------- */

export default function EmployeeWeeklyDTRPage() {
  const { user, loading: authLoading } = useAuth();
  const [weekStart, setWeekStart] = useState<string>(() => mondayOf(new Date()));
  const [days, setDays] = useState<WeeklyDayRecord[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const weekDates = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)),
    [weekStart],
  );

  const currentWeekStart = mondayOf(new Date());
  const isCurrentWeek = weekStart === currentWeekStart;
  // No future weeks — you can't work days that haven't happened
  const canGoNext = weekStart < currentWeekStart;

  const load = useCallback(async () => {
    if (!user?.id) return;
    setLoading(true);
    setError(null);
    try {
      // One fetch per day — GET /api/dtr/punches?date=… is per work_date.
      // loadWeekDays fires all 7 in parallel and pairs stints the same way
      // the admin timesheet does.
      setDays(await loadWeekDays(weekDates, dtrService.getPunches));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load DTR");
    } finally {
      setLoading(false);
    }
  }, [user?.id, weekDates]);

  useEffect(() => {
    if (!authLoading && user) {
      void load();
    }
  }, [authLoading, user, load]);

  const totals = useMemo(() => {
    const list = days ?? [];
    return {
      regular: list.reduce((s, d) => s + d.hours, 0),
      overtime: list.reduce((s, d) => s + d.overtime, 0),
    };
  }, [days]);

  const totalHours = totals.regular + totals.overtime;

  if (authLoading) {
    return (
      <PageShell>
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-emerald-500 border-t-transparent" />
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell>
      <div className="space-y-6">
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
            <Button
              variant="secondary"
              onClick={load}
              className="mt-3 text-rose-700 border-rose-300 hover:bg-rose-50"
            >
              Try again
            </Button>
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
              <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
                <div>
                  <div className="text-xs uppercase tracking-widest text-zinc-400">
                    Total Hours
                  </div>
                  <div className="mono mt-2 text-4xl font-semibold">
                    {fmtH(totalHours)}
                  </div>
                </div>
                <div className="grid flex-1 max-w-xs grid-cols-2 gap-3">
                  <div className="rounded-2xl bg-white/10 p-3">
                    <div className="text-xs text-zinc-400">Regular</div>
                    <div className="mono mt-1 text-xl">{fmtH(totals.regular)}</div>
                  </div>
                  <div className="rounded-2xl bg-white/10 p-3">
                    <div className="text-xs text-zinc-400">Overtime</div>
                    <div className="mono mt-1 text-xl">{fmtH(totals.overtime)}</div>
                  </div>
                </div>
              </div>
            </Card>

            {/* Daily log */}
            <Card className="p-6">
              <h2 className="mb-5 text-xl font-bold text-zinc-900">Daily Log</h2>
              {days.every((d) => d.stints.length === 0) ? (
                <div className="text-center py-12">
                  <svg
                    className="mx-auto h-12 w-12 text-zinc-300"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                    />
                  </svg>
                  <p className="mt-4 text-zinc-500">No punches recorded this week</p>
                </div>
              ) : (
                <div className="space-y-0">
                  {days.map((d) => {
                    const worked = d.hours + d.overtime;
                    return (
                      <div
                        key={d.date}
                        className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-t border-zinc-100 py-4 first:border-0"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-zinc-900">{d.dayName}</span>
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
                                  {st.inProgress && <Badge tone="blue">On shift</Badge>}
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
                        <div className="text-right mt-2 sm:mt-0">
                          <div className="mono font-semibold text-zinc-900">
                            {d.stints.length > 0 ? `${fmtHM(worked)}` : "—"}
                          </div>
                          {d.overtime > 0 && (
                            <div className="text-[10px] font-semibold uppercase tracking-wider text-amber-600">
                              +{fmtHM(d.overtime)} OT
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>

            {/* Footnote: how the numbers break down */}
            <p className="text-center text-[11px] leading-relaxed text-zinc-400">
              Regular hours are the first 8 per day; the rest count as overtime.
              A TIME OUT closed by an admin is marked{" "}
              <span className="font-semibold text-violet-600">Admin</span>. Flagged
              punches are waiting for admin review.
            </p>
          </>
        )}
      </div>
    </PageShell>
  );
}
