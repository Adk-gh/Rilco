import { useState, useEffect, useCallback } from "react";
import type { ReactNode } from "react";
import { useAuth } from "../../../hooks/useAuth";
import dtrService, { type DTRPunch } from "../../../services/dtr.service";
import SelfiePunchSheet, { type Site, type Punch } from "../../../components/common/SelfiePunchSheet";
import { toast } from "react-toastify";
import { Icon } from "../../../components/common/ui";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

type EmployeeDTRPageProps = {
  /** Optional site override - if not provided, will fetch from backend based on role */
  sites?: Site[];
};

/** Punch types for office/warehouse staff */
type ClockAction = "TIME IN" | "BREAK OUT" | "BREAK IN" | "TIME OUT";

type Phase = "idle" | "working" | "break" | "done";

/** A completed TIME IN → TIME OUT stint from an earlier shift today. */
type PriorStint = {
  tin: Date;
  tout: Date;
  hours: number;
  /** TIME OUT was inserted by an admin override (no selfie/GPS) */
  adminClosed: boolean;
  /** Review queue state of the closing TIME OUT */
  reviewStatus: string | null;
};

/* -------------------------------------------------------------------------- */
/* Constants                                                                  */
/* -------------------------------------------------------------------------- */

const DEFAULT_SITE: Site = { name: "RILCO Office", lat: 14.5834, lng: 121.0512 };

const STEPS: { label: ClockAction; title: string }[] = [
  { label: "TIME IN", title: "Time in" },
  { label: "BREAK OUT", title: "Break out" },
  { label: "BREAK IN", title: "Break in" },
  { label: "TIME OUT", title: "Time out" },
];

const CARD = "rounded-2xl border border-zinc-200 bg-white";

const BTN_BASE =
  "inline-flex h-12 sm:h-14 w-full items-center justify-center gap-2 rounded-xl px-4 text-sm sm:text-base font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-800/40 focus-visible:ring-offset-2 disabled:cursor-not-allowed touch-manipulation";

const BTN_PRIMARY =
  "bg-blue-800 text-white shadow-sm hover:bg-blue-900 active:bg-blue-950 disabled:bg-zinc-200 disabled:text-zinc-400 disabled:shadow-none";

const BTN_SECONDARY =
  "border border-zinc-300 bg-white text-zinc-800 shadow-sm hover:bg-zinc-50 active:bg-zinc-100 disabled:border-zinc-200 disabled:bg-zinc-50 disabled:text-zinc-400 disabled:shadow-none";

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

/** Format hours as "03h: 20m". */
const fmtHM = (h: number): string => {
  const totalMinutes = Math.max(0, Math.floor(h * 60));
  const hh = Math.floor(totalMinutes / 60);
  const mm = totalMinutes % 60;
  return `${String(hh).padStart(2, "0")}h: ${String(mm).padStart(2, "0")}m`;
};

/** Selfie URL on a punch. */
const punchPhoto = (p: Punch | null): string | undefined => {
  if (!p) return undefined;
  const r = p as unknown as Record<string, unknown>;
  const v = r.selfie ?? r.photo ?? r.photoUrl ?? r.photo_url ?? r.image ?? r.imageUrl;
  return typeof v === "string" && v ? v : undefined;
};

/** "TIME IN" -> "Time in" */
const labelCase = (l: string): string => l.charAt(0) + l.slice(1).toLowerCase();

/** Short local time, e.g. "08:05 AM". */
const fmtTime = (d: Date): string =>
  d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

/* -------------------------------------------------------------------------- */
/* Small shared components (module level so they keep a stable identity)      */
/* -------------------------------------------------------------------------- */

function ActionButton({
  variant = "primary",
  onClick,
  disabled,
  className = "",
  children,
}: {
  variant?: "primary" | "secondary";
  onClick?: () => void;
  disabled?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`${BTN_BASE} ${variant === "primary" ? BTN_PRIMARY : BTN_SECONDARY} ${className}`}
    >
      {children}
    </button>
  );
}

const STATUS_STYLES: Record<Phase, { label: string; pill: string; dot: string }> = {
  idle: { label: "Not timed in", pill: "bg-zinc-100 text-zinc-700", dot: "bg-zinc-400" },
  working: { label: "On duty", pill: "bg-blue-50 text-blue-800", dot: "bg-blue-800" },
  break: { label: "On break", pill: "bg-amber-50 text-amber-700", dot: "bg-amber-500" },
  done: { label: "Shift complete", pill: "bg-zinc-100 text-zinc-700", dot: "bg-zinc-500" },
};

function StatusPill({ phase }: { phase: Phase }) {
  const s = STATUS_STYLES[phase];
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold ${s.pill}`}
    >
      <span className={`h-2 w-2 rounded-full ${s.dot}`} />
      {s.label}
    </span>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-zinc-50 px-3 py-3 text-center sm:text-left">
      <div className="text-xs text-zinc-500">{label}</div>
      <div className="mono mt-0.5 text-sm font-semibold text-zinc-900 sm:text-base">{value}</div>
    </div>
  );
}

/** The one place that decides which buttons to show. Used inline (desktop) and in the sticky bar (mobile). */
function Actions({
  phase,
  breakDone,
  onAction,
}: {
  phase: Phase;
  breakDone: boolean;
  onAction: (a: ClockAction) => void;
}) {
  if (phase === "done") {
    return (
      <ActionButton onClick={() => onAction("TIME IN")}>
        <Icon name="fa-camera" />
        Start another shift
      </ActionButton>
    );
  }

  if (phase === "idle") {
    return (
      <ActionButton onClick={() => onAction("TIME IN")}>
        <Icon name="fa-camera" />
        Time in
      </ActionButton>
    );
  }

  const onBreak = phase === "break";
  return (
    <div className="grid grid-cols-2 gap-3">
      {onBreak ? (
        <ActionButton onClick={() => onAction("BREAK IN")}>
          <Icon name="fa-play" />
          End break
        </ActionButton>
      ) : (
        <ActionButton
          variant="secondary"
          onClick={() => onAction("BREAK OUT")}
          disabled={breakDone}
        >
          <Icon name="fa-mug-hot" />
          Take break
        </ActionButton>
      )}
      <ActionButton
        variant={onBreak ? "secondary" : "primary"}
        onClick={() => onAction("TIME OUT")}
        disabled={onBreak}
      >
        <Icon name="fa-camera" />
        Time out
      </ActionButton>
    </div>
  );
}

/** Four fixed steps for the day. Done steps show selfie + time + site, pending ones stay dimmed. */
function Timeline({
  punchByLabel,
  nextLabel,
  onPreview,
}: {
  punchByLabel: Record<ClockAction, Punch | null>;
  nextLabel: ClockAction | null;
  onPreview: (p: Punch) => void;
}) {
  return (
    <ol className="space-y-1">
      {STEPS.map((step, i) => {
        const p = punchByLabel[step.label];
        const isNext = step.label === nextLabel;
        const photo = punchPhoto(p);

        const indicator = (
          <span
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
              p
                ? "bg-blue-800 text-white"
                : isNext
                ? "border-2 border-blue-800 text-blue-800"
                : "border border-zinc-300 text-zinc-400"
            }`}
          >
            {p ? <Icon name="fa-check" /> : i + 1}
          </span>
        );

        if (!p) {
          return (
            <li key={step.label} className="flex items-center gap-3 rounded-xl px-2 py-2.5">
              {indicator}
              <span className="min-w-0 flex-1">
                <span
                  className={`block text-sm font-medium ${
                    isNext ? "text-zinc-900" : "text-zinc-400"
                  }`}
                >
                  {step.title}
                </span>
                <span className="block text-xs text-zinc-400">
                  {isNext ? "Up next" : "Pending"}
                </span>
              </span>
            </li>
          );
        }

        return (
          <li key={step.label}>
            <button
              type="button"
              onClick={() => onPreview(p)}
              aria-label={`Preview ${step.title} selfie`}
              className="flex w-full items-center gap-3 rounded-xl px-2 py-2.5 text-left transition-colors hover:bg-zinc-50"
            >
              {indicator}
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium text-zinc-900">{step.title}</span>
                <span
                  className={`block truncate text-xs ${
                    p.siteName ? "text-zinc-500" : "text-amber-600"
                  }`}
                >
                  {p.siteName || "Outside site"}
                </span>
              </span>
              <span className="mono text-sm text-zinc-700">{fmtTime(new Date(p.iso))}</span>
              <span className="h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-zinc-100">
                {photo ? (
                  <img src={photo} alt="" className="h-full w-full object-cover" />
                ) : (
                  <span className="flex h-full w-full items-center justify-center text-zinc-400">
                    <Icon name="fa-camera" />
                  </span>
                )}
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}

/* -------------------------------------------------------------------------- */
/* EmployeeDTRPage - Shared component for Office Staff & Warehouse Staff      */
/* Pattern: Time In -> Break Out -> Break In -> Time Out                      */
/*                                                                            */
/* Mobile : single column, thumb-zone sticky action bar                       */
/* Desktop: two-column dashboard, actions inline in the timer card            */
/* -------------------------------------------------------------------------- */

export default function EmployeeDTRPage({
  sites: overrideSites,
}: EmployeeDTRPageProps) {
  const { user, loading: authLoading } = useAuth();

  const [, setPunches] = useState<DTRPunch[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [sites, setSites] = useState<Site[]>(overrideSites || []);
  const [activeSheet, setActiveSheet] = useState<string | null>(null);
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date());

  // Employee profile data
  const [employeeId, setEmployeeId] = useState<string>("");
  const [employeeName, setEmployeeName] = useState<string>("");

  // Shift tracking states
  const [shiftStart, setShiftStart] = useState<Date | null>(null);
  const [shiftEnd, setShiftEnd] = useState<Date | null>(null);

  // Break tracking states
  const [breakStart, setBreakStart] = useState<Date | null>(null);
  const [breakEnd, setBreakEnd] = useState<Date | null>(null);
  const [totalBreakMs, setTotalBreakMs] = useState<number>(0);

  // Selfie proof for each clock event
  const [inPunch, setInPunch] = useState<Punch | null>(null);
  const [breakOutPunch, setBreakOutPunch] = useState<Punch | null>(null);
  const [breakInPunch, setBreakInPunch] = useState<Punch | null>(null);
  const [outPunch, setOutPunch] = useState<Punch | null>(null);

  // Completed shifts from earlier today (split-shift support)
  const [priorStints, setPriorStints] = useState<PriorStint[]>([]);

  const [previewPunch, setPreviewPunch] = useState<Punch | null>(null);
  const [, setTick] = useState(0);

  /* -------------------------------------------------------------------------- */
  /* Load existing punches on mount                                             */
  /* -------------------------------------------------------------------------- */

  const loadActiveShift = useCallback(async () => {
    if (!user) return;
    try {
      setIsLoading(true);
      const data = await dtrService.getActiveShiftPunches();
      const loadedPunches = data.punches || [];
      setPunches(loadedPunches);

      // Reset local state first
      setShiftStart(null);
      setShiftEnd(null);
      setBreakStart(null);
      setBreakEnd(null);
      setTotalBreakMs(0);
      setInPunch(null);
      setBreakOutPunch(null);
      setBreakInPunch(null);
      setOutPunch(null);
      setPriorStints([]);

      // Also fetch today's full punch list to show completed shifts
      // from earlier today (split-shift support). Best-effort: if it
      // fails the page still works without the "Earlier today" line.
      try {
        const today = new Date();
        const localToday = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
        const allToday = await dtrService.getPunches(localToday);

        // Pair TIME IN → TIME OUT chronologically; pairs fully closed
        // BEFORE the current active shift are prior stints.
        const tins: Date[] = [];
        const closed: PriorStint[] = [];
        for (const p of allToday) {
          if (p.label === "TIME IN") {
            tins.push(new Date(p.iso));
          } else if (p.label === "TIME OUT") {
            const tin = tins.shift();
            if (tin)
              closed.push({
                tin,
                tout: new Date(p.iso),
                hours: (new Date(p.iso).getTime() - tin.getTime()) / 3_600_000,
                adminClosed: !!p.adminInserted,
                reviewStatus: p.reviewStatus ?? null,
              });
          }
        }
        // Stints that closed before the active shift started (or all of
        // them when no shift is active) count as "earlier today".
        const cutoff = data.activeShift && loadedPunches.length
          ? new Date(loadedPunches[0].iso).getTime()
          : Infinity;
        const stints = closed.filter((s) => s.tout.getTime() < cutoff);
        setPriorStints(stints);
      } catch (e) {
        console.error("Failed to load today's punches:", e);
      }

      // Rebuild state from loaded punches
      for (const p of loadedPunches) {
        const label = p.label as ClockAction;
        if (label === "TIME IN") {
          setInPunch(p);
          setShiftStart(new Date(p.iso));
        } else if (label === "BREAK OUT") {
          setBreakOutPunch(p);
          setBreakStart(new Date(p.iso));
        } else if (label === "BREAK IN") {
          setBreakInPunch(p);
          setBreakEnd(new Date(p.iso));
          // calculate break duration from BREAK OUT to BREAK IN
          const breakOut = loadedPunches.find((x) => x.label === "BREAK OUT");
          if (breakOut) {
            setTotalBreakMs(new Date(p.iso).getTime() - new Date(breakOut.iso).getTime());
          }
        } else if (label === "TIME OUT") {
          setOutPunch(p);
          setShiftEnd(new Date(p.iso));
        }
      }

      setLastRefresh(new Date());
    } catch (error) {
      console.error("Failed to load active shift:", error);
      toast.error("Failed to load time record");
    } finally {
      setIsLoading(false);
    }
  }, [user, overrideSites]);

  // Load sites for this role
  useEffect(() => {
    if (overrideSites) {
      setSites(overrideSites);
      return;
    }

    async function fetchSites() {
      try {
        const data = await dtrService.getSitesForCurrentUser();
        setSites(data.sites || []);
      } catch (error) {
        console.error("Failed to load sites:", error);
        setSites([DEFAULT_SITE]);
      }
    }
    fetchSites();
  }, [overrideSites]);

  // Load employee profile
  useEffect(() => {
    if (!user) return;

    import("../../../services/supabase").then(({ supabase }) => {
      supabase
        .from("employee_profiles")
        .select("employee_id, full_name")
        .eq("id", user.id)
        .maybeSingle()
        .then(({ data, error }) => {
          if (error) {
            console.error("Failed to load employee profile:", error);
            return;
          }
          if (data) {
            setEmployeeId(data.employee_id || "");
            setEmployeeName(data.full_name || "");
          }
        });
    });
  }, [user?.id]);

  // Load active shift on mount and when user changes
  useEffect(() => {
    if (!authLoading && user) {
      loadActiveShift();
    }
  }, [authLoading, user, loadActiveShift]);

  // Live clock (re-render every second so timers update)
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(id);
  }, []);

  /* -------------------------------------------------------------------------- */
  /* Derived values                                                             */
  /* -------------------------------------------------------------------------- */

  const now = new Date();
  const formattedEmployeeId = employeeId || user?.id || "";

  const onBreak = !!breakStart && !breakEnd;

  const phase: Phase = !shiftStart ? "idle" : shiftEnd ? "done" : onBreak ? "break" : "working";

  // Shift time minus finished breaks minus a break still in progress
  const ongoingBreakMs = breakStart && !breakEnd ? now.getTime() - breakStart.getTime() : 0;
  const shiftHours = shiftStart
    ? Math.max(
        0,
        ((shiftEnd || now).getTime() - shiftStart.getTime() - totalBreakMs - ongoingBreakMs) /
          3_600_000
      )
    : 0;
  const breakHours = (totalBreakMs + ongoingBreakMs) / 3_600_000;

  const punchByLabel: Record<ClockAction, Punch | null> = {
    "TIME IN": inPunch,
    "BREAK OUT": breakOutPunch,
    "BREAK IN": breakInPunch,
    "TIME OUT": outPunch,
  };

  const nextLabel: ClockAction | null =
    phase === "idle"
      ? "TIME IN"
      : phase === "working"
      ? breakInPunch
        ? "TIME OUT"
        : "BREAK OUT"
      : phase === "break"
      ? "BREAK IN"
      : null;

  const heroSubtext =
    phase === "idle"
      ? "Take a selfie to time in."
      : phase === "break" && breakStart
      ? `On break since ${fmtTime(breakStart)}`
      : phase === "working"
      ? "Working"
      : shiftStart && shiftEnd
      ? `${fmtTime(shiftStart)} to ${fmtTime(shiftEnd)}`
      : "";

  /* -------------------------------------------------------------------------- */
  /* Clock action handlers (call dtrService.submitPunch)                        */
  /* -------------------------------------------------------------------------- */

  const timeIn = async (p: Punch) => {
    try {
      const punch = await dtrService.submitPunch(p);
      setInPunch(punch);
      setShiftStart(new Date(punch.iso));
      setShiftEnd(null);
      setTotalBreakMs(0);
      setBreakStart(null);
      setBreakEnd(null);
      setBreakOutPunch(null);
      setBreakInPunch(null);
    } catch (err: any) {
      alert(err.message || "Failed to submit punch");
    }
  };

  const startBreak = async (p: Punch) => {
    try {
      const punch = await dtrService.submitPunch(p);
      setBreakOutPunch(punch);
      setBreakStart(new Date(punch.iso));
      setBreakEnd(null);
    } catch (err: any) {
      alert(err.message || "Failed to submit punch");
    }
  };

  const endBreak = async (p: Punch) => {
    try {
      const punch = await dtrService.submitPunch(p);
      const end = new Date(punch.iso);
      if (breakStart) {
        setTotalBreakMs((prev) => prev + (end.getTime() - breakStart.getTime()));
      }
      setBreakInPunch(punch);
      setBreakStart(null);
      setBreakEnd(end);
    } catch (err: any) {
      alert(err.message || "Failed to submit punch");
    }
  };

  const timeOut = async (p: Punch) => {
    try {
      const punch = await dtrService.submitPunch(p);
      const end = new Date(punch.iso);
      // Close any break that's still running
      if (breakStart && !breakEnd) {
        setTotalBreakMs((prev) => prev + (end.getTime() - breakStart.getTime()));
        setBreakEnd(end);
      }
      setOutPunch(punch);
      setShiftEnd(end);
    } catch (err: any) {
      alert(err.message || "Failed to submit punch");
    }
  };

  /* -------------------------------------------------------------------------- */
  /* Page                                                                       */
  /* -------------------------------------------------------------------------- */

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-50">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-blue-800 border-t-transparent" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-50">
        <p className="text-zinc-500">Please log in</p>
      </div>
    );
  }

  const displayName = employeeName || user.user_metadata?.full_name || user.email;

  return (
    <>
      {/* ───────── Status strip (page title lives in the sticky header) ───────── */}
      <header className="border-b border-zinc-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <p className="truncate text-sm font-medium text-zinc-600">
            {displayName}
            {employeeId ? ` • ${employeeId}` : ""}
          </p>
          <div className="flex shrink-0 items-center gap-3">
            <StatusPill phase={phase} />
            <div className="hidden text-xs text-zinc-400 sm:block">
              {now.toLocaleDateString([], {
                weekday: "long",
                year: "numeric",
                month: "long",
                day: "numeric",
              })}
            </div>
          </div>
        </div>
      </header>

      {/* ───────── Main ───────── */}
      <main className="mx-auto flex min-h-[calc(100dvh-9rem)] max-w-7xl flex-col px-4 pt-4 sm:px-6 sm:pt-6 lg:min-h-0 lg:px-8 lg:pt-8 lg:pb-12">
        <div className="grid gap-4 lg:grid-cols-5 lg:gap-6">
          {/* HERO: timer, stats and (on desktop) the actions */}
          <section className={`${CARD} flex flex-col p-5 sm:p-6 lg:col-span-3 lg:p-8`}>
            <div className="text-center lg:text-left">
              <div className="text-xs font-medium uppercase tracking-wide text-zinc-500">
                {phase === "idle" ? "Current time" : phase === "done" ? "Total worked" : "Time on shift"}
              </div>
              <div className="mono mt-2 text-5xl font-semibold tracking-tight text-zinc-900">
                {phase === "idle"
                  ? now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })
                  : fmtHM(shiftHours)}
              </div>
              <p className="mt-2 text-sm text-zinc-500">{heroSubtext}</p>
            </div>

            {shiftStart && (
              <div className="mt-6 grid grid-cols-3 gap-2 sm:gap-3">
                <Stat label="Worked" value={fmtHM(shiftHours)} />
                <Stat label="Breaks" value={fmtHM(breakHours)} />
                <Stat
                  label={shiftEnd ? "Ended" : "Started"}
                  value={fmtTime(shiftEnd || shiftStart)}
                />
              </div>
            )}

            {/* Earlier completed shifts today (split-shift support) */}
            {priorStints.length > 0 && (
              <div className="mt-4 rounded-xl bg-zinc-50 px-4 py-3">
                <div className="flex items-baseline justify-between">
                  <div className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                    Earlier today
                  </div>
                  <div className="text-xs text-zinc-400">
                    {priorStints.length} {priorStints.length === 1 ? "shift" : "shifts"} ·{" "}
                    {fmtHM(priorStints.reduce((acc, s) => acc + s.hours, 0))} total
                  </div>
                </div>
                <div className="mt-2 space-y-1.5">
                  {priorStints.map((s, i) => (
                    <div
                      key={`${s.tin.getTime()}-${i}`}
                      className="flex items-center justify-between gap-2 rounded-lg bg-white px-3 py-2 ring-1 ring-zinc-100"
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-zinc-400">#{i + 1}</span>
                        <span className="font-mono text-sm text-zinc-800">
                          {fmtTime(s.tin)} – {fmtTime(s.tout)}
                        </span>
                        {s.adminClosed && (
                          <span
                            className="rounded bg-violet-100 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-violet-700"
                            title="Your TIME OUT was recorded by an admin — no selfie or GPS"
                          >
                            Admin
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        {s.reviewStatus === "approved" && (
                          <span
                            className="rounded bg-emerald-50 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-emerald-700"
                            title="Approved by admin"
                          >
                            Approved
                          </span>
                        )}
                        {s.reviewStatus === "rejected" && (
                          <span
                            className="rounded bg-rose-50 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-rose-700"
                            title="Rejected by admin — talk to your supervisor"
                          >
                            Rejected
                          </span>
                        )}
                        <span className="font-mono text-sm font-medium text-zinc-600">
                          {fmtHM(s.hours)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Desktop actions (inline) */}
            <div className="mt-auto hidden pt-8 lg:block">
              <Actions phase={phase} breakDone={!!breakInPunch} onAction={setActiveSheet} />
            </div>
          </section>

          {/* SIDE: today's timeline */}
          <aside className={`${CARD} p-4 sm:p-5 lg:col-span-2`}>
            <div className="mb-2 flex items-center justify-between px-2">
              <h2 className="text-base font-semibold text-zinc-900">Today&apos;s punches</h2>
              <button
                type="button"
                onClick={loadActiveShift}
                disabled={isLoading}
                aria-label="Refresh"
                title={`Last updated ${lastRefresh.toLocaleTimeString()}`}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2 text-xs font-medium text-zinc-600 transition-colors hover:bg-zinc-100 disabled:opacity-50"
              >
                <svg
                  className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                  />
                </svg>
                <span className="hidden sm:inline">{lastRefresh.toLocaleTimeString()}</span>
              </button>
            </div>
            <Timeline
              punchByLabel={punchByLabel}
              nextLabel={nextLabel}
              onPreview={setPreviewPunch}
            />
          </aside>
        </div>

        {/* Mobile actions (sticky bar in the thumb zone) */}
        <div className="sticky bottom-0 z-10 -mx-4 mt-auto border-t border-zinc-200 bg-white/90 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur sm:-mx-6 sm:px-6 lg:hidden">
          <div className="mx-auto max-w-md">
            <Actions phase={phase} breakDone={!!breakInPunch} onAction={setActiveSheet} />
          </div>
        </div>
      </main>

      {/* Selfie Preview Modal: bottom sheet on mobile, centered dialog on desktop */}
      {previewPunch && (
        <div
          className="fixed inset-0 z-[60] flex items-end justify-center bg-black/70 sm:items-center sm:p-4"
          onClick={() => setPreviewPunch(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-md overflow-hidden rounded-t-2xl bg-white sm:rounded-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {punchPhoto(previewPunch) ? (
              <img
                src={punchPhoto(previewPunch)}
                alt={`${previewPunch.label} selfie`}
                className="max-h-[60vh] w-full object-cover"
              />
            ) : (
              <div className="flex h-56 items-center justify-center bg-zinc-100 text-sm text-zinc-400">
                No photo available
              </div>
            )}
            <div className="space-y-1 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
              <div className="font-semibold">{labelCase(previewPunch.label)}</div>
              <div className="text-sm text-zinc-500">
                {new Date(previewPunch.iso).toLocaleString([], {
                  weekday: "short",
                  month: "short",
                  day: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </div>
              <div
                className={`text-sm font-medium ${
                  previewPunch.siteName ? "text-zinc-600" : "text-amber-600"
                }`}
              >
                {previewPunch.siteName || "Outside site"}
              </div>
              {previewPunch.lat != null && previewPunch.lng != null && (
                <div className="mono text-xs text-zinc-400">
                  {Number(previewPunch.lat).toFixed(5)}, {Number(previewPunch.lng).toFixed(5)}
                  {previewPunch.accuracy != null &&
                    ` · ±${Math.round(Number(previewPunch.accuracy))}m`}
                </div>
              )}
              <ActionButton
                onClick={() => setPreviewPunch(null)}
                variant="secondary"
                className="mt-3"
              >
                Close
              </ActionButton>
            </div>
          </div>
        </div>
      )}

      {/* Selfie Punch Sheet Modal */}
      {activeSheet && (
        <SelfiePunchSheet
          label={activeSheet as ClockAction}
          sites={sites.length > 0 ? sites : [DEFAULT_SITE]}
          radiusM={200}
          enforceGeofence={false}
          employeeId={formattedEmployeeId}
          employeeName={displayName}
          onCancel={() => setActiveSheet(null)}
          onConfirm={(p) => {
            if (activeSheet === "TIME IN") timeIn(p);
            else if (activeSheet === "BREAK OUT") startBreak(p);
            else if (activeSheet === "BREAK IN") endBreak(p);
            else if (activeSheet === "TIME OUT") timeOut(p);
            setActiveSheet(null);
          }}
        />
      )}
    </>
  );
}