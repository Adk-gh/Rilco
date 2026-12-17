import supabase from './supabase';
import api from './api';
import dtrService from './dtr.service';
import type { Employee } from '../types/employee.types';
import type { Trip } from '../types/trip.types';

/** Hours worked per day before overtime kicks in */
const STANDARD_HOURS = 8;
/** Clock-ins after this hour (24h) count as late */
const LATE_AFTER = 9;

/** Row shape of the dtr_punches table (see backend/db/migrations/20261212_add_dtr_punches_and_sites.sql) */
export interface PunchRow {
  id: string;
  user_id: string;
  work_date: string; // YYYY-MM-DD
  label: string;
  punched_at: string; // ISO timestamp
  within_site: boolean;
  nearest_site: string | null;
  photo_url: string | null;
  employee_id: string | null;
  employee_name: string | null;
  review_status?: 'approved' | 'rejected' | null;
  /** Admin override marking (see 20261217_add_admin_override_and_drop_unique_label.sql) */
  admin_inserted?: boolean;
  inserted_by?: string | null;
  inserted_at?: string | null;
}

/** One worked interval within a day (split shifts produce several) */
export interface Stint {
  timeIn: string | null; // ISO
  timeOut: string | null; // ISO; null while the stint is still open
  /** dtr_punches row id of the TIME IN (for admin edit) */
  timeInId: string | null;
  /** dtr_punches row id of the TIME OUT (for admin edit) */
  timeOutId: string | null;
  breakOut: string | null; // ISO
  breakIn: string | null; // ISO
  hours: number; // worked hours in this stint (breaks deducted)
  nightHours: number; // night-diff hours in this stint
  inProgress: boolean;
  /** TIME OUT was inserted by an admin override, not by the employee */
  adminClosed: boolean;
}

/** One employee's punches on one day */
export interface DayRecord {
  date: string; // YYYY-MM-DD
  timeIn: string | null; // first stint's time in (kept for CSV/summary compat)
  timeOut: string | null; // last stint's time out (null while open)
  breakOut: string | null; // first stint's break out
  breakIn: string | null; // first stint's break in
  hours: number;
  overtime: number;
  nightHours: number; // hours worked between 22:00-06:00 (night differential)
  late: boolean;
  flagged: boolean; // punched outside any site
  flaggedIds: string[]; // punch ids off-site AND not yet approved
  inProgress: boolean; // TIME IN without TIME OUT yet
  stints: Stint[]; // all worked intervals this day, in punch order
}

/** A driver trip for the week (from driver_trips; driver_id == employee id) */
export interface TripInfo {
  date: string; // local YYYY-MM-DD of departure
  origin: string;
  destination: string;
  purpose: string;
  depart: string | null; // HH:MM
  arrive: string | null; // HH:MM
  status: Trip['status'];
}

/** One selfie punch, for the photo compilation */
export interface PunchPhoto {
  id: string;
  date: string; // work_date YYYY-MM-DD
  label: string;
  time: string; // HH:MM of punched_at
  url: string;
  flagged: boolean; // off-site AND not approved
}

/** One employee's full week */
export interface EmployeeWeek {
  employee: Employee;
  days: DayRecord[];
  trips: TripInfo[];
  photos: PunchPhoto[];
  regularHours: number;
  overtimeHours: number;
  nightHours: number; // total night differential hours for the week
  totalHours: number;
  daysPresent: number;
  daysLate: number;
  flaggedCount: number;
  flaggedPunchIds: string[];
  status: 'Complete' | 'Pending' | 'Flagged' | 'No Record';
}

export interface WeekData {
  weekStart: string; // Monday, YYYY-MM-DD
  weekEnd: string; // Sunday, YYYY-MM-DD
  rows: EmployeeWeek[];
}

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function addDays(iso: string, n: number): string {
  const d = new Date(`${iso}T00:00:00`);
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Monday of the week containing the given date */
export function mondayOf(d: Date): string {
  const date = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const dow = (date.getDay() + 6) % 7; // 0 = Monday
  date.setDate(date.getDate() - dow);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function dayName(iso: string): string {
  return DAY_NAMES[new Date(`${iso}T00:00:00`).getDay()];
}

/** Format a 24h hour (0-23) + minute as "H:MM AM/PM" */
function to12h(h: number, m: number): string {
  const ampm = h >= 12 ? 'PM' : 'AM';
  const hh = h % 12 === 0 ? 12 : h % 12;
  return `${hh}:${pad(m)} ${ampm}`;
}

/** Format an ISO timestamp as local HH:MM AM/PM */
export function formatClock(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '—';
  return to12h(d.getHours(), d.getMinutes());
}

/**
 * Extract HH:MM from a Postgres time/timestamp string without going through
 * `new Date()` — driver_trips stores `departure_time` as TIME WITH TIME ZONE
 * ("14:30:00+00") and dates as "2026-12-15 00:00:00+00", neither of which
 * `new Date()` parses reliably. The driver app writes bare local "HH:MM(:SS)"
 * strings, and Supabase (UTC session) round-trips the digits unchanged, so
 * pulling them straight from the raw string preserves the driver's local time.
 */
function pgClock(v: string | null | undefined): string | null {
  if (!v) return null;
  const m = v.match(/(\d{1,2}):(\d{2})/);
  return m ? to12h(Number(m[1]), Number(m[2])) : null;
}

/** YYYY-MM-DD part of a Postgres date/timestamp string ("2026-12-15 00:00:00+00") */
function pgDate(v: string | null | undefined): string | null {
  if (!v) return null;
  return v.split(' ')[0].split('T')[0] || null;
}

/** Raw 24h "HH:MM" for sorting (not for display) */
function pg24h(v: string | null | undefined): string | null {
  if (!v) return null;
  const m = v.match(/(\d{1,2}):(\d{2})/);
  return m ? `${pad(Number(m[1]))}:${m[2]}` : null;
}

function hoursBetween(aISO: string, bISO: string): number {
  return (new Date(bISO).getTime() - new Date(aISO).getTime()) / 3_600_000;
}

function buildDay(date: string, dayPunches: PunchRow[]): DayRecord {
  // Pair punches into stints chronologically: each TIME IN opens a stint and
  // owns the BREAK OUT / BREAK IN / TIME OUT that follow it, until the next
  // TIME IN. Split shifts (morning + night on the same work_date) produce
  // several stints; their hours add up on the day row.
  const stints: Stint[] = [];
  let current: {
    tin: PunchRow | null;
    tout: PunchRow | null;
    bout: PunchRow | null;
    bin: PunchRow | null;
  } | null = null;

  const closeStint = () => {
    if (!current) return;
    const { tin, tout, bout, bin } = current;

    let hours = 0;
    let nightHours = 0;
    if (tin && tout) {
      let worked = hoursBetween(tin.punched_at, tout.punched_at);
      if (bout && bin) {
        const breakDuration = hoursBetween(bout.punched_at, bin.punched_at);
        worked = Math.max(0, worked - breakDuration);
      }
      hours = worked;
      nightHours = calculateNightHours(
        new Date(tin.punched_at),
        new Date(tout.punched_at),
        bout ? new Date(bout.punched_at) : null,
        bin ? new Date(bin.punched_at) : null,
      );
    }

    stints.push({
      timeIn: tin?.punched_at ?? null,
      timeOut: tout?.punched_at ?? null,
      timeInId: tin?.id ?? null,
      timeOutId: tout?.id ?? null,
      breakOut: bout?.punched_at ?? null,
      breakIn: bin?.punched_at ?? null,
      hours: round2(hours),
      nightHours: round2(nightHours),
      inProgress: !!tin && !tout,
      adminClosed: !!tout?.admin_inserted,
    });
    current = null;
  };

  for (const p of dayPunches) {
    if (p.label === 'TIME IN') {
      // A new TIME IN while a stint is open (shouldn't happen with the
      // backend guard, but don't lose the open stint's hours if it does)
      closeStint();
      current = { tin: p, tout: null, bout: null, bin: null };
    } else if (!current) {
      continue; // punch before any TIME IN — ignore
    } else if (p.label === 'TIME OUT') {
      current.tout = p;
      closeStint();
    } else if (p.label === 'BREAK OUT') {
      current.bout = p;
    } else if (p.label === 'BREAK IN') {
      current.bin = p;
    }
  }
  closeStint(); // flush an open (in-progress) stint

  // Day totals: overtime applies on the combined daily total
  let totalWorked = stints.reduce((s, st) => s + st.hours, 0);
  const overtime = Math.max(0, totalWorked - STANDARD_HOURS);
  const hours = totalWorked - overtime;
  const nightHours = stints.reduce((s, st) => s + st.nightHours, 0);

  const first = stints[0] ?? null;
  const tin = first?.timeIn ?? null;
  const tout = stints.length > 0 ? stints[stints.length - 1].timeOut : null;
  const inProgress = stints.some((st) => st.inProgress);

  const tinDate = tin ? new Date(tin) : null;
  const late = !!tinDate && tinDate.getHours() + tinDate.getMinutes() / 60 > LATE_AFTER;

  // A punch counts as flagged only if it's off-site AND not already approved
  const flaggedIds = dayPunches
    .filter((p) => p.within_site === false && p.review_status !== 'approved')
    .map((p) => p.id);
  const flagged = flaggedIds.length > 0;

  return {
    date,
    timeIn: tin,
    timeOut: tout,
    breakOut: first?.breakOut ?? null,
    breakIn: first?.breakIn ?? null,
    hours: round2(hours),
    overtime: round2(overtime),
    nightHours: round2(nightHours),
    late,
    flagged,
    flaggedIds,
    inProgress,
    stints,
  };
}

/**
 * Night-differential hours: time worked between 22:00 (10 PM) and 06:00 (6 AM),
 * per Philippine Labor Code Art. 86.
 *
 * Night windows repeat daily: [day 22:00 -> next day 06:00). We walk every
 * window the shift could touch and sum its overlap with the worked interval
 * [time in, time out). Using absolute timestamps (not clock hours) makes
 * shifts that cross midnight — and forgotten punch-outs that span days —
 * come out right automatically.
 *
 * Only the part of the unpaid break that falls inside a night window is
 * deducted, so a daytime lunch break never eats into night-diff hours.
 */
function calculateNightHours(
  tinDate: Date,
  toutDate: Date,
  breakOut: Date | null,
  breakIn: Date | null,
): number {
  const msInDay = 86_400_000;
  const NIGHT_START_MIN = 22 * 60; // 22:00 in minutes-of-day
  const NIGHT_END_MIN = 6 * 60; // 06:00 the next morning

  const midnightOf = (d: Date) =>
    new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

  /** overlap (minutes) of [aMs, bMs) with window [wStartMs, wEndMs) */
  const overlapMin = (aMs: number, bMs: number, wStartMs: number, wEndMs: number) =>
    Math.max(0, Math.min(bMs, wEndMs) - Math.max(aMs, wStartMs)) / 60_000;

  const tinMs = tinDate.getTime();
  const toutMs = toutDate.getTime();
  if (toutMs <= tinMs) return 0;

  // First window that can overlap: the one opened the evening before time-in
  // (covers a 00:00-06:00 clock-out). Last: the one opening on time-out's day.
  const firstDay = midnightOf(tinDate) - msInDay;
  const lastDay = midnightOf(new Date(toutMs - 1)); // -1 ms: a 00:00 punch-out belongs to the previous day
  const windowCount = Math.round((lastDay - firstDay) / msInDay) + 1;

  let nightMinutes = 0;
  let breakNightMinutes = 0;

  for (let i = 0; i < windowCount; i++) {
    const dayMs = firstDay + i * msInDay;
    const wStart = dayMs + NIGHT_START_MIN * 60_000; // 22:00 today
    const wEnd = dayMs + msInDay + NIGHT_END_MIN * 60_000; // 06:00 tomorrow

    nightMinutes += overlapMin(tinMs, toutMs, wStart, wEnd);
    if (breakOut && breakIn) {
      breakNightMinutes += overlapMin(
        breakOut.getTime(),
        breakIn.getTime(),
        wStart,
        wEnd,
      );
    }
  }

  return Math.max(0, nightMinutes - breakNightMinutes) / 60;
}

function csvCell(value: string | number): string {
  const s = String(value);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export const adminTimesheetService = {
  /**
   * Load every (active) employee's timesheet for the week starting `weekStart` (Monday).
   * Employees come from the backend API; punches come straight from Supabase
   * (RLS policy "Admins can view all punches" allows admin access).
   */
  async getWeekData(weekStart: string): Promise<WeekData> {
    const weekEnd = addDays(weekStart, 6);

    const [
      { employees },
      { data: punches, error },
      { data: trips, error: tripsError },
    ] = await Promise.all([
      api.getEmployees(),
      supabase
        .from('dtr_punches')
        .select('*')
        .gte('work_date', weekStart)
        .lte('work_date', weekEnd)
        .order('punched_at', { ascending: true }),
      // RLS policy "Admins can view all trips" allows admin reads.
      // driver_id is the auth user id, which equals employee_profiles.id.
      supabase
        .from('driver_trips')
        .select('driver_id, origin, destination, purpose, departure_date, departure_time, arrival_date, arrival_time, status')
        .gte('departure_date', weekStart)
        .lte('departure_date', weekEnd),
    ]);

    if (error) throw new Error(error.message);
    if (tripsError) throw new Error(tripsError.message);

    // Group trips by driver (local departure date, since departure_date is TIMESTAMPTZ).
    // Sort on raw 24h strings first — formatted 12h times ("9:00 AM") don't sort lexicographically.
    const tripsByDriver = new Map<string, TripInfo[]>();
    const rawTrips = ((trips ?? []) as Array<{
      driver_id: string;
      origin: string;
      destination: string;
      purpose: string | null;
      departure_date: string;
      departure_time: string | null;
      arrival_date: string | null;
      arrival_time: string | null;
      status: Trip['status'];
    }>).sort(
      (a, b) =>
        (pgDate(a.departure_date) ?? '').localeCompare(pgDate(b.departure_date) ?? '') ||
        (pg24h(a.departure_time ?? a.departure_date) ?? '').localeCompare(
          pg24h(b.departure_time ?? b.departure_date) ?? '',
        ),
    );
    for (const t of rawTrips) {
      if (!tripsByDriver.has(t.driver_id)) tripsByDriver.set(t.driver_id, []);
      tripsByDriver.get(t.driver_id)!.push({
        date: pgDate(t.departure_date) ?? '', // local YYYY-MM-DD as written by the driver
        origin: t.origin,
        destination: t.destination,
        purpose: t.purpose || '',
        depart: pgClock(t.departure_time) ?? pgClock(t.departure_date),
        arrive: t.arrival_time || t.arrival_date
          ? pgClock(t.arrival_time) ?? pgClock(t.arrival_date)
          : null,
        status: t.status,
      });
    }

    const punchRows = ((punches ?? []) as PunchRow[]).filter(
      (p) => typeof p.work_date === 'string' && typeof p.punched_at === 'string',
    );

    // Group punches: user_id -> work_date -> punches
    const byUser = new Map<string, Map<string, PunchRow[]>>();
    for (const p of punchRows) {
      if (!byUser.has(p.user_id)) byUser.set(p.user_id, new Map());
      const days = byUser.get(p.user_id)!;
      if (!days.has(p.work_date)) days.set(p.work_date, []);
      days.get(p.work_date)!.push(p);
    }

    const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

    const rows: EmployeeWeek[] = (employees || [])
      // Admins don't clock in/out, so they don't belong on the timesheet page
      .filter((e) => e.status !== 'inactive' && e.role?.name !== 'Admin')
      .map((emp) => {
        const dayMap = byUser.get(emp.id);
        const days = weekDays.map((date) => buildDay(date, dayMap?.get(date) ?? []));

        const flaggedPunchIds = (dayMap
          ? [...dayMap.values()].flat()
          : []
        )
          .filter((p) => p.within_site === false && p.review_status !== 'approved')
          .map((p) => p.id);

        // Selfie photos for the compilation (skip punches without a photo)
        const photos: PunchPhoto[] = (dayMap
          ? [...dayMap.values()].flat()
          : []
        )
          .sort((a, b) => a.punched_at.localeCompare(b.punched_at))
          .filter((p) => p.photo_url)
          .map((p) => ({
            id: p.id,
            date: p.work_date,
            label: p.label,
            time: formatClock(p.punched_at),
            url: p.photo_url as string,
            flagged: p.within_site === false && p.review_status !== 'approved',
          }));

        const trips = tripsByDriver.get(emp.id) ?? [];

        const regularHours = round2(days.reduce((s, d) => s + d.hours, 0));
        const overtimeHours = round2(days.reduce((s, d) => s + d.overtime, 0));
        const nightHours = round2(days.reduce((s, d) => s + d.nightHours, 0));
        const daysPresent = days.filter((d) => d.timeIn).length;
        const daysLate = days.filter((d) => d.late).length;

        const status: EmployeeWeek['status'] =
          flaggedPunchIds.length > 0
            ? 'Flagged'
            : days.some((d) => d.inProgress)
              ? 'Pending'
              : daysPresent > 0
                ? 'Complete'
                : 'No Record';

        return {
          employee: emp,
          days,
          trips,
          photos,
          regularHours,
          overtimeHours,
          nightHours,
          totalHours: round2(regularHours + overtimeHours),
          daysPresent,
          daysLate,
          flaggedCount: flaggedPunchIds.length,
          flaggedPunchIds,
          status,
        };
      });

    return { weekStart, weekEnd, rows };
  },

  /**
   * Approve a list of punch IDs via the backend review endpoint (admin only).
   * Returns how many were approved.
   */
  async approvePunches(punchIds: string[]): Promise<number> {
    for (const id of punchIds) {
      await dtrService.reviewPunch(id, 'approve');
    }
    return punchIds.length;
  },
};

/** Build a payroll-style CSV of the week's punches (days with no punches are skipped) */
export function weekToCsv(week: WeekData): string {
  const head = [
    'Employee ID',
    'Name',
    'Department',
    'Date',
    'Day',
    'Time In',
    'Break Out',
    'Break In',
    'Time Out',
    'Hours',
    'Overtime',
    'Night Diff',
    'Flagged',
  ];
  const lines = [head.join(',')];
  for (const row of week.rows) {
    for (const d of row.days) {
      if (!d.timeIn && !d.timeOut && !d.breakOut && !d.breakIn) continue;
      // Split shifts: each stint joined with " / " on one row
      lines.push(
        [
          csvCell(row.employee.employee_id),
          csvCell(row.employee.full_name),
          csvCell(row.employee.department || ''),
          d.date,
          dayName(d.date),
          csvCell(d.stints.map((s) => formatClock(s.timeIn)).join(' / ')),
          csvCell(d.stints.map((s) => formatClock(s.breakOut)).join(' / ')),
          csvCell(d.stints.map((s) => formatClock(s.breakIn)).join(' / ')),
          csvCell(
            d.stints
              .map((s) => formatClock(s.timeOut) + (s.adminClosed ? ' (admin)' : ''))
              .join(' / '),
          ),
          d.hours.toFixed(2),
          d.overtime.toFixed(2),
          d.nightHours.toFixed(2),
          d.flagged ? 'YES' : '',
        ].join(','),
      );
    }
  }
  return lines.join('\n');
}

/** Trigger a browser download of the week's CSV */
export function downloadWeekCsv(week: WeekData): void {
  const csv = weekToCsv(week);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `timesheet_${week.weekStart}_to_${week.weekEnd}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export default adminTimesheetService;
