import { isoOf } from "../components/common/DatePicker";

/* -------------------------------------------------------------------------- */
/* Shared weekly-DTR computation — used by the driver and employee weekly DTR */
/* pages so their numbers always match the admin timesheet's rules.           */
/* -------------------------------------------------------------------------- */

/** Hours worked per day before overtime kicks in (same as admin timesheet) */
export const STANDARD_HOURS = 8;

export const DAY_NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/** One punch as returned by GET /api/dtr/punches?date=… (camelCase mapping) */
export type WeeklyPunch = {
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
export type WeeklyStint = {
  tin: Date;
  tout: Date | null;
  hours: number;
  inProgress: boolean;
  adminClosed: boolean;
  reviewStatus: string | null;
};

/** One day's worked record. */
export type WeeklyDayRecord = {
  date: string;
  dayName: string;
  stints: WeeklyStint[];
  hours: number; // regular (up to 8h)
  overtime: number;
  inProgress: boolean;
  flagged: boolean; // off-site punch not yet approved
};

const pad = (n: number): string => String(n).padStart(2, "0");

/** Monday of the week containing `d`, as YYYY-MM-DD. */
export function mondayOf(d: Date): string {
  const date = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const dow = (date.getDay() + 6) % 7; // 0 = Monday
  date.setDate(date.getDate() - dow);
  return isoOf(date);
}

export function addDays(iso: string, n: number): string {
  const d = new Date(`${iso}T00:00:00`);
  d.setDate(d.getDate() + n);
  return isoOf(d);
}

/** "Mon, Dec 15" */
export function dayLabel(iso: string): string {
  return new Date(`${iso}T00:00:00`).toLocaleDateString([], {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

/** "Dec 15 – Dec 21" */
export function rangeLabel(startIso: string, endIso: string): string {
  const f = (iso: string) =>
    new Date(`${iso}T00:00:00`).toLocaleDateString([], {
      month: "short",
      day: "numeric",
    });
  return `${f(startIso)} – ${f(endIso)}`;
}

/** "8.0" hours, one decimal like the totals card. */
export function fmtH(h: number): string {
  return (Math.round(h * 10) / 10).toFixed(1);
}

/** "7h 30m" */
export function fmtHM(h: number): string {
  const mins = Math.max(0, Math.floor(h * 60));
  return `${Math.floor(mins / 60)}h ${pad(mins % 60)}m`;
}

/** "08:05 AM" */
export function fmtClock(d: Date): string {
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

/**
 * Pair a day's punches into stints the same way the admin timesheet does
 * (admin.timesheet.service.ts buildDay): each TIME IN opens a stint and owns
 * the BREAK OUT/BREAK IN/TIME OUT that follow it until the next TIME IN —
 * split shifts produce several stints. Overtime applies on the combined
 * daily total.
 */
export function buildDay(date: string, punches: WeeklyPunch[]): WeeklyDayRecord {
  const stints: WeeklyStint[] = [];
  let tin: WeeklyPunch | null = null;
  let tout: WeeklyPunch | null = null;
  let bout: WeeklyPunch | null = null;
  let bin: WeeklyPunch | null = null;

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

/**
 * Fetch one week's punches through the backend (7 parallel per-day calls —
 * GET /api/dtr/punches is per work_date) and build day records.
 */
export async function loadWeekDays(
  weekDates: string[],
  getPunches: (date?: string) => Promise<{ id: string; label: string; iso: string; withinSite: boolean; adminInserted?: boolean; reviewStatus?: string | null }[]>,
): Promise<WeeklyDayRecord[]> {
  const perDay = await Promise.all(weekDates.map((date) => getPunches(date)));
  return weekDates.map((date, i) =>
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
  );
}
