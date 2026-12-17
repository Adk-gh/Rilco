import { useState, useEffect } from "react";
import type { ReactNode } from "react";
import { useAuth } from "../../../hooks/useAuth";
import DriverHeader from "./DriverHeader";
import { Card, Icon, Select } from "../../../components/common/ui";
import SelfiePunchSheet, { Punch, Site } from "../../../components/common/SelfiePunchSheet";
import dtrService from "../../../services/dtr.service";
import tripService from "../../../services/trip.service";
import type { TripFormData } from "../../../types/trip.types";
import { supabase } from "../../../services/supabase";

// Project type from database
type Project = {
  id: string;
  name: string;
  description: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

/* -------------------------------------------------------------------------- */
/* Site config from database                                                  */
/* -------------------------------------------------------------------------- */

/* How close (in meters) a driver must be to a site to count as "on site". */
const SITE_RADIUS_M = 200;

/* false = allow the punch but flag it as "outside site" */
/* true  = block the capture button unless the driver is inside a site radius */
const ENFORCE_GEOFENCE = false;

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

/* -------------------------------------------------------------------------- */
/* Style tokens — one accent colour (blue) for the main action in each state. */
/* Change the accent here and it updates everywhere.                          */
/* -------------------------------------------------------------------------- */

const CARD = "border border-zinc-200 p-5";

const BTN_BASE =
  "inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-800/40 focus-visible:ring-offset-2 disabled:cursor-not-allowed";

/* Main action: deep navy-blue accent */
const BTN_PRIMARY =
  "bg-blue-800 text-white shadow-sm hover:bg-blue-900 active:bg-blue-950 disabled:bg-zinc-200 disabled:text-zinc-400 disabled:shadow-none";

/* Supporting actions: white with a clear outline */
const BTN_SECONDARY =
  "border border-zinc-300 bg-white text-zinc-800 shadow-sm hover:bg-zinc-50 active:bg-zinc-100 disabled:border-zinc-200 disabled:bg-zinc-50 disabled:text-zinc-400 disabled:shadow-none";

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

type ClockAction = "TIME IN" | "BREAK OUT" | "BREAK IN" | "TIME OUT";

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
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

/** Hours between two dates (never negative). */
const hours = (from: Date, to: Date): number =>
  Math.max(0, (to.getTime() - from.getTime()) / 3_600_000);

/** Format a number of hours as "9h: 15m". */
const fmtDuration = (h: number): string => {
  const totalMinutes = Math.max(0, Math.floor(h * 60));
  return `${Math.floor(totalMinutes / 60)}h: ${String(totalMinutes % 60).padStart(2, "0")}m`;
};

/** Format hours as "03h: 20m". */
const fmtHM = (h: number): string => {
  const totalMinutes = Math.max(0, Math.floor(h * 60));
  const hh = Math.floor(totalMinutes / 60);
  const mm = totalMinutes % 60;
  return `${String(hh).padStart(2, "0")}h: ${String(mm).padStart(2, "0")}m`;
};

/** Selfie URL on a punch — checks the usual field names (adjust to your Punch type). */
const punchPhoto = (p: Punch | null): string | undefined => {
  if (!p) return undefined;
  const r = p as unknown as Record<string, unknown>;
  const v = r.selfie ?? r.photo ?? r.photoUrl ?? r.photo_url ?? r.image ?? r.imageUrl;
  return typeof v === "string" && v ? v : undefined;
};

/** "TIME IN" -> "Time in" */
const labelCase = (l: string): string => l.charAt(0) + l.slice(1).toLowerCase();

/** YYYY-MM-DD in the device's local timezone (toISOString gives the UTC date). */
const localDate = (d: Date): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** Format a Date as a short local time, e.g. "08:05 AM". */
const fmtTime = (d: Date): string =>
  d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

/* -------------------------------------------------------------------------- */
/* Punch list (selfie + time + site for each clock event)                     */
/* -------------------------------------------------------------------------- */

function PunchList({
  punches,
  onPreview,
}: {
  punches: Array<Punch | null>;
  onPreview: (p: Punch) => void;
}) {
  const list = punches.filter((p): p is Punch => !!p);
  if (list.length === 0) return null;

  return (
    <ul className="divide-y divide-zinc-100 rounded-xl border border-zinc-200">
      {list.map((p) => {
        const photo = punchPhoto(p);
        return (
          <li key={p.label}>
            <button
              type="button"
              onClick={() => onPreview(p)}
              aria-label={`Preview ${labelCase(p.label)} selfie`}
              className="flex w-full items-center gap-3 px-3 py-2.5 text-left hover:bg-zinc-50"
            >
              <span className="h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-zinc-100">
                {photo ? (
                  <img
                    src={photo}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span className="flex h-full w-full items-center justify-center text-zinc-400">
                    <Icon name="fa-camera" />
                  </span>
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium text-zinc-900">
                  {labelCase(p.label)}
                </span>
                <span
                  className={`block truncate text-xs ${
                    p.siteName ? "text-zinc-500" : "text-amber-600"
                  }`}
                >
                  {p.siteName || "Outside site"}
                </span>
              </span>
              <span className="mono text-sm text-zinc-700">
                {fmtTime(new Date(p.iso))}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

export default function DriverDTRDashboardPage() {
  const { user } = useAuth();
  // Fetch employee_id from employee_profiles on mount
  const [employeeId, setEmployeeId] = useState<string>("");
  const [employeeName, setEmployeeName] = useState<string>("");
  // Fetch sites from database for trip location dropdown
  const [sites, setSites] = useState<Site[]>([]);
  const [loadingSites, setLoadingSites] = useState(true);
  // Fetch projects from database for trip project dropdown
  const [projects, setProjects] = useState<Project[]>([]);
  const [loadingProjects, setLoadingProjects] = useState(true);

  // Shift (attendance) — independent from trips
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

  const [selfieFor, setSelfieFor] = useState<ClockAction | null>(null);
  const [previewPunch, setPreviewPunch] = useState<Punch | null>(null);

  // Bumped after a new TIME IN so the loader re-fetches the fresh shift + trips
  const [reloadKey, setReloadKey] = useState(0);

  // Trip / project tracking
  const [legs, setLegs] = useState<Array<{ id: string | number; project: string; location: string; start: Date; end?: Date }>>([]);
  const [activeLeg, setActiveLeg] = useState<{ id: string | number; project: string; location: string; start: Date; ot?: boolean } | null>(null);
  const [projectId, setProjectId] = useState("");
  const [project, setProject] = useState("");
  const [location, setLocation] = useState("");
  const [, setTick] = useState(0);

  /* -------------------------------------------------------------------------- */
  /* Load existing punches AND TRIPS for today on mount                         */
  /* -------------------------------------------------------------------------- */

  useEffect(() => {
    if (!user) return;

    // Load Punches - fetch active shift (across dates if needed)
    dtrService.getActiveShiftPunches().then((result) => {
      const { punches, activeShift } = result;

      // Reset local state first (so a re-opened shift starts fresh)
      setInPunch(null);
      setBreakOutPunch(null);
      setBreakInPunch(null);
      setOutPunch(null);
      setShiftStart(null);
      setShiftEnd(null);
      setBreakStart(null);
      setBreakEnd(null);
      setTotalBreakMs(0);
      setPriorStints([]);

      for (const p of punches) {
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
          const breakOut = punches.find(x => x.label === "BREAK OUT");
          if (breakOut) {
            setTotalBreakMs((new Date(p.iso).getTime() - new Date(breakOut.iso).getTime()));
          }
        } else if (label === "TIME OUT") {
          setOutPunch(p);
          setShiftEnd(new Date(p.iso));
        }
      }

      // Derive completed shifts from earlier today (split-shift support).
      // Best-effort: if it fails the page still works without the line.
      dtrService.getPunches().then((allToday) => {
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
        const cutoff = activeShift && punches.length
          ? new Date(punches[0].iso).getTime()
          : Infinity;
        setPriorStints(closed.filter((s) => s.tout.getTime() < cutoff));
      }).catch((e) => console.error("Failed to load today's punches:", e));

      // If no active shift from server but we have a shiftStart from previous session,
      // keep the local state (handles edge cases)
      if (!activeShift && !shiftStart) {
        // No active shift - start fresh
        setShiftStart(null);
        setShiftEnd(null);
      }

      // Find the TIME IN punch from server response to get shift date
      // This works on initial load when shiftStart state hasn't updated yet
      const timeInPunch = punches.find(p => p.label === "TIME IN");
      const timeInDate = timeInPunch ? new Date(timeInPunch.iso) : null;

      // Load Trips ONLY if there's an active shift
      // Use the shift's work_date (from TIME IN punch) to filter trips
      if (activeShift && timeInPunch && timeInDate) {
        const shiftDate = localDate(timeInDate); // YYYY-MM-DD of the shift start
        console.log('Loading trips for shift date:', shiftDate, 'after:', timeInDate);

        tripService.getByDriver(user.id).then((trips) => {
          console.log('All trips from DB:', trips);
          // Filter trips by the shift's date AND status AND occurring AFTER time-in
          const shiftTrips = trips.filter(t => {
            const matchesDate = t.departure_date?.split('T')[0] === shiftDate;

            // Check if trip occurred after time-in
            const depTime = (t.departure_time || '00:00').replace(/\+\d{2}$/, '');
            const tripStart = new Date(`${t.departure_date?.split('T')[0]}T${depTime}`);
            const isAfterTimeIn = tripStart >= timeInDate;

            // If the shift is already finished, don't show in-progress trips from other shifts
            const isCompleted = t.status === 'completed';
            const isInProgress = t.status === 'in_progress';
            const isScheduled = t.status === 'scheduled'; // Legacy/fallback

            // If we are currently on an active shift, show in-progress and scheduled trips
            if (activeShift) return matchesDate && isAfterTimeIn && (isCompleted || isInProgress || isScheduled);
            // If the shift is done, only show completed trips
            return matchesDate && isAfterTimeIn && isCompleted;
          });
          console.log('Shift trips:', shiftTrips);
          const formattedLegs: Array<{ id: string | number; project: string; location: string; start: Date; end?: Date }> = [];
          let currentActive: { id: string | number; project: string; location: string; start: Date; ot?: boolean } | null = null;

          shiftTrips.forEach(t => {
            // Handle departure_time which might be in HH:MM or HH:MM:SS format (may have +00 suffix)
            const depDate = t.departure_date?.split('T')[0] || t.departure_date;
            // Strip timezone suffix from time (e.g., "22:25:00+00" -> "22:25:00")
            const depTime = (t.departure_time || '00:00').replace(/\+\d{2}$/, '');
            const start = new Date(`${depDate}T${depTime}`);

            // Validate start date
            if (isNaN(start.getTime())) {
              console.warn('Invalid start date for trip:', t);
              return;
            }

            // Only completed trips have an arrival date/time; active trips don't
            let end: Date | undefined;
            if (t.status === 'completed' && t.arrival_date) {
              const arrDate = t.arrival_date.split('T')[0];
              const arrTime = (t.arrival_time || '00:00').replace(/\+\d{2}$/, '');
              const parsed = new Date(`${arrDate}T${arrTime}`);
              if (isNaN(parsed.getTime())) {
                console.warn('Invalid end date for trip:', t);
              } else {
                end = parsed;
              }
            }

            // Completed trips go in the log; the open trip is tracked as activeLeg only
            if (t.status === 'completed') {
              formattedLegs.push({
                id: t.id,
                project: t.purpose || "",
                location: t.origin || "",
                start,
                end,
              });
            } else if (!currentActive) {
              currentActive = {
                id: t.id,
                project: t.purpose || "",
                location: t.origin || "",
                start,
                ot: false,
              };
            }
          });

          setLegs(formattedLegs);
          setActiveLeg(currentActive);
        }).catch(err => {
          console.error('Failed to load trips:', err);
        });
      } else {
        // No active shift - clear trips
        setLegs([]);
        setActiveLeg(null);
      }
    }).catch(console.error);
  }, [user?.id, reloadKey]);

  /* -------------------------------------------------------------------------- */
  /* Live clock (re-render every second so timers update)                       */
  /* -------------------------------------------------------------------------- */

  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(id);
  }, []);

  /* -------------------------------------------------------------------------- */
  /* Load employee profile, sites and projects                                  */
  /* -------------------------------------------------------------------------- */

  useEffect(() => {
    if (!user) return;

    // employee_profiles.id is the same uuid as auth.users.id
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

    // NOTE: "sites" and "projects" table names are still assumptions.
    supabase
      .from("sites")
      .select("*")
      .order("name")
      .then(({ data, error }) => {
        if (error) console.error("Failed to load sites:", error);
        else setSites((data as Site[]) || []);
        setLoadingSites(false);
      });

    supabase
      .from("projects")
      .select("*")
      .eq("is_active", true)
      .order("name")
      .then(({ data, error }) => {
        if (error) console.error("Failed to load projects:", error);
        else setProjects((data as Project[]) || []);
        setLoadingProjects(false);
      });
  }, [user?.id]);

  /* -------------------------------------------------------------------------- */
  /* Derived values                                                             */
  /* -------------------------------------------------------------------------- */

  const now = new Date();
  const formattedEmployeeId = employeeId;

  const onShift = !!shiftStart && !shiftEnd;
  const onBreak = !!breakStart && !breakEnd;

  // Completed legs + the currently running one
  const tripHours =
    legs.reduce((sum, l) => sum + hours(l.start, l.end || now), 0) +
    (activeLeg ? hours(activeLeg.start, now) : 0);

  // Shift time minus finished breaks minus a break still in progress
  const ongoingBreakMs = breakStart && !breakEnd ? now.getTime() - breakStart.getTime() : 0;
  const shiftHours = shiftStart
    ? Math.max(
        0,
        ((shiftEnd || now).getTime() - shiftStart.getTime() - totalBreakMs - ongoingBreakMs) /
          3_600_000
      )
    : 0;

  const standbyHours = Math.max(0, shiftHours - tripHours);

  // Active trip first, then finished trips newest first
  const timeline: Array<{
    id: string | number;
    project: string;
    location: string;
    start: Date;
    end?: Date;
    active: boolean;
  }> = [
    ...(activeLeg ? [{ ...activeLeg, end: undefined, active: true }] : []),
    ...[...legs]
      .sort((a, b) => b.start.getTime() - a.start.getTime())
      .map((l) => ({ ...l, active: false })),
  ];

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
      // Re-fetch trips for the fresh shift
      setReloadKey((k) => k + 1);
    } catch (err: any) {
      alert(err.message || "Failed to submit punch");
    }
  };

  const startBreak = async (p: Punch) => {
    try {
      const punch = await dtrService.submitPunch(p);
      setBreakOutPunch(punch);
      // Pause any active trip if on break
      if (activeLeg) {
        const time = new Date(punch.iso).toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' });
        // Use shift's date for overnight shift consistency
        const dateStr = shiftStart ? localDate(shiftStart) : localDate(new Date(punch.iso));
        if (typeof activeLeg.id === 'string') {
          tripService.update(activeLeg.id, {
            arrival_date: dateStr,
            arrival_time: time,
            status: 'completed'
          }).catch(err => console.error("Failed to end active trip on break:", err));
        }
        setLegs((v) => [...v, { ...activeLeg, end: new Date(punch.iso) }]);
        setActiveLeg(null);
      }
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
      // Close any trip or break that's still running
      if (activeLeg) {
        const time = end.toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' });
        // Use shift's date for overnight shift consistency
        const dateStr = shiftStart ? localDate(shiftStart) : localDate(end);
        if (typeof activeLeg.id === 'string') {
          tripService.update(activeLeg.id, {
            arrival_date: dateStr,
            arrival_time: time,
            status: 'completed'
          }).catch(err => console.error("Failed to end active trip on timeout:", err));
        }
        setLegs((v) => [...v, { ...activeLeg, end }]);
        setActiveLeg(null);
      }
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

  const startTrip = async () => {
    if (!onShift || onBreak) return;

    // Use shift's date (from TIME IN) for overnight shifts
    const shiftDate = shiftStart ? localDate(shiftStart) : localDate(new Date());
    const timeNow = new Date().toTimeString().split(' ')[0]; // "HH:MM:SS"

    try {
      console.log('Starting trip with project ID:', projectId, 'project name:', project, 'location:', location, 'shift date:', shiftDate);
      // Create trip record in trips table with in_progress status
      const trip: TripFormData & { driver_id: string; status: string } = {
        driver_id: user?.id || "",
        project_id: projectId || null,
        vehicle_id: null,
        origin: location || "",
        destination: location || "",
        purpose: project || "Trip",
        departure_date: shiftDate,
        departure_time: timeNow,
        status: 'in_progress',
      };

      const createdTrip = await tripService.create(trip);
      console.log('Trip created successfully:', createdTrip);

      setActiveLeg({
        id: createdTrip.id,
        project,
        location,
        start: new Date(),
        ot: false,
      });
      setProjectId("");
      setProject("");
      setLocation("");
    } catch (err) {
      console.error('Failed to start trip error:', err);
      alert("Failed to start trip: " + (err instanceof Error ? err.message : String(err)));
    }
  };

  const endTrip = async () => {
    if (!activeLeg) return;
    const now = new Date();
    // Use shift's date for overnight shifts (consistent with departure_date)
    const shiftDate = shiftStart ? localDate(shiftStart) : localDate(now);
    const time = now.toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' });

    try {
      if (typeof activeLeg.id === 'string') {
        await tripService.update(activeLeg.id, {
          arrival_date: shiftDate,
          arrival_time: time,
          status: 'completed'
        });
      }
      setLegs((v) => [...v, { ...activeLeg, end: now }]);
      setActiveLeg(null);
    } catch (err) {
      console.error("Failed to end trip in DB:", err);
      // Still end it locally for UI responsiveness
      setLegs((v) => [...v, { ...activeLeg, end: now }]);
      setActiveLeg(null);
    }
  };

  /* -------------------------------------------------------------------------- */
  /* Page                                                                       */
  /* -------------------------------------------------------------------------- */

  return (
    <>
      <DriverHeader
        title="Driver DTR"
        subtitle={new Date().toLocaleDateString([], {
          weekday: "long",
          month: "long",
          day: "numeric",
          year: "numeric",
        })}
      />
      <main className="mx-auto max-w-md space-y-4 p-4 pb-24">
        {/* ───────── Before clock-in ───────── */}
        {!shiftStart && (
          <Card className={CARD}>
            <h2 className="text-base font-semibold">Start your shift</h2>
            <p className="mt-1 text-sm text-zinc-500">
              Take a selfie to time in. You can start a trip once you're
              assigned.
            </p>
            <ActionButton
              onClick={() => setSelfieFor("TIME IN")}
              variant="primary"
              className="mt-5"
            >
              <Icon name="fa-camera" />
              Time in
            </ActionButton>
          </Card>
        )}

        {/* ───────── On duty ───────── */}
        {shiftStart && !shiftEnd && (
          <Card className={CARD}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-medium">
                <span
                  className={`h-2 w-2 rounded-full ${
                    onBreak ? "bg-zinc-400" : "bg-blue-800"
                  }`}
                />
                {onBreak ? "On break" : "On duty"}
              </div>
              <div className="text-xs text-zinc-500">
                Since {fmtTime(shiftStart)}
              </div>
            </div>

            <div className="mono mt-4 text-4xl font-semibold tracking-tight">
              {fmtHM(shiftHours)}
            </div>
            <p className="mt-1 text-sm text-zinc-500">
              {onBreak && breakStart
                ? `On break since ${fmtTime(breakStart)}`
                : activeLeg
                ? `On trip · ${activeLeg.project}`
                : "Standing by at the office"}
            </p>

            <div className="mt-5">
              <PunchList
                punches={[inPunch, breakOutPunch, breakInPunch, outPunch]}
                onPreview={setPreviewPunch}
              />
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3">
              {onBreak ? (
                <ActionButton
                  onClick={() => setSelfieFor("BREAK IN")}
                  variant="primary"
                >
                  <Icon name="fa-play" />
                  End break
                </ActionButton>
              ) : (
                <ActionButton
                  onClick={() => setSelfieFor("BREAK OUT")}
                  variant="secondary"
                  disabled={!!breakInPunch}
                >
                  <Icon name="fa-mug-hot" />
                  Take break
                </ActionButton>
              )}
              <ActionButton
                onClick={() => setSelfieFor("TIME OUT")}
                variant="secondary"
                disabled={onBreak}
              >
                <Icon name="fa-camera" />
                Time out
              </ActionButton>
            </div>
          </Card>
        )}

        {/* ───────── Shift complete ───────── */}
        {shiftStart && shiftEnd && (
          <Card className={CARD}>
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold">Shift complete</h2>
              <div className="text-xs text-zinc-500">
                {fmtTime(shiftStart)} to {fmtTime(shiftEnd)}
              </div>
            </div>
            <div className="mono mt-4 text-4xl font-semibold tracking-tight">
              {fmtHM(shiftHours)}
            </div>
            <p className="mt-1 text-sm text-zinc-500">
              Breaks: {fmtHM(totalBreakMs / 3_600_000)}
            </p>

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

            <div className="mt-5">
              <PunchList
                punches={[inPunch, breakOutPunch, breakInPunch, outPunch]}
                onPreview={setPreviewPunch}
              />
            </div>

            <ActionButton
              onClick={() => setSelfieFor("TIME IN")}
              variant="primary"
              className="mt-5"
            >
              <Icon name="fa-camera" />
              Start another shift
            </ActionButton>
          </Card>
        )}

        {/* ───────── Trip card (only while on shift and not on break) ───────── */}
        {onShift && !onBreak && (
          activeLeg ? (
            <Card className={CARD}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-medium">
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full rounded-full bg-blue-500 opacity-60 motion-safe:animate-ping" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-blue-800" />
                  </span>
                  Trip in progress
                </div>
                <Icon name="fa-route" className="text-zinc-400" />
              </div>
              <h2 className="mt-4 text-base font-semibold">{activeLeg.project}</h2>
              <p className="text-sm text-zinc-500">{activeLeg.location}</p>
              <div className="mono my-5 text-4xl font-semibold tracking-tight">
                {fmtDuration(hours(activeLeg.start, now))}
              </div>
              <ActionButton onClick={endTrip} variant="primary">
                <Icon name="fa-stop" />
                End trip
              </ActionButton>
            </Card>
          ) : (
            <Card className={CARD}>
              <h2 className="text-base font-semibold">Start a trip</h2>
              <p className="mt-1 text-sm text-zinc-500">
                Choose your project and location.
              </p>
              <div className="mt-5 space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-600">
                    Project
                  </label>
                  <Select
                    className="w-full"
                    value={projectId}
                    onChange={(e) => {
                      const id = e.target.value;
                      setProjectId(id);
                      const found = projects.find((p) => p.id === id);
                      setProject(found ? found.name : "");
                    }}
                  >
                    <option value="" disabled>Select project</option>
                    {loadingProjects ? (
                      <option>Loading projects...</option>
                    ) : (
                      projects.map((proj) => (
                        <option key={proj.id} value={proj.id}>
                          {proj.name}
                        </option>
                      ))
                    )}
                  </Select>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-600">
                    Location
                  </label>
                  <Select
                    className="w-full"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                  >
                    <option value="" disabled>Select location/site</option>
                    {loadingSites ? (
                      <option>Loading sites...</option>
                    ) : (
                      sites.map((site, index) => (
                        <option key={site.id || index} value={site.name}>
                          {site.name}
                        </option>
                      ))
                    )}
                  </Select>
                </div>
                <ActionButton
                  onClick={startTrip}
                  variant="primary"
                  disabled={!projectId || !location}
                >
                  <Icon name="fa-play" />
                  Start trip
                </ActionButton>
              </div>
            </Card>
          )
        )}

        {/* ───────── Shift trip log ───────── */}
        <Card className={CARD}>
          <div className="mb-5 flex items-end justify-between">
            <div>
              <h2 className="text-base font-semibold">Shift trips</h2>
              <p className="mt-0.5 text-xs text-zinc-500">
                {timeline.length === 0
                  ? "Nothing logged yet"
                  : `${timeline.length} ${timeline.length === 1 ? "trip" : "trips"}`}
              </p>
            </div>
            <div className="text-right">
              <div className="mono text-lg font-semibold leading-none">
                {fmtDuration(tripHours)}
              </div>
              <div className="mt-1 text-xs text-zinc-500">Total trip time</div>
            </div>
          </div>

          {timeline.length === 0 ? (
            <p className="rounded-xl bg-zinc-50 px-4 py-5 text-center text-sm text-zinc-500">
              Your trips will show up here as soon as you start one.
            </p>
          ) : (
            <ol>
              {timeline.map((t, i) => {
                const isLast = i === timeline.length - 1;
                const [clock, meridiem] = fmtTime(t.start).split(/\s+/);
                return (
                  <li key={t.id} className="flex gap-3">
                    <div className="w-12 shrink-0 pt-0.5 text-right leading-tight">
                      <div className="mono text-sm font-semibold">{clock}</div>
                      {meridiem && (
                        <div className="text-xs text-zinc-400">{meridiem}</div>
                      )}
                    </div>

                    <div className="flex flex-col items-center">
                      {t.active ? (
                        <span className="relative mt-1.5 flex h-3 w-3">
                          <span className="absolute inline-flex h-full w-full rounded-full bg-blue-500 opacity-60 motion-safe:animate-ping" />
                          <span className="relative inline-flex h-3 w-3 rounded-full bg-blue-800" />
                        </span>
                      ) : (
                        <span className="mt-1.5 h-3 w-3 rounded-full border-2 border-zinc-300 bg-white" />
                      )}
                      {!isLast && <span className="mt-1 w-px flex-1 bg-zinc-200" />}
                    </div>

                    <div className={`min-w-0 flex-1 ${isLast ? "" : "pb-5"}`}>
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="truncate text-sm font-semibold">
                            {t.project || "Trip"}
                          </div>
                          {t.location && (
                            <div className="truncate text-xs text-zinc-500">
                              {t.location}
                            </div>
                          )}
                        </div>
                        <div className="shrink-0 text-right">
                          <div
                            className={`mono text-sm font-semibold ${
                              t.active ? "text-blue-800" : ""
                            }`}
                          >
                            {fmtDuration(hours(t.start, t.end || now))}
                          </div>
                          <div
                            className={`text-xs ${
                              t.active ? "text-blue-800" : "text-zinc-400"
                            }`}
                          >
                            {t.active
                              ? "In progress"
                              : t.end
                              ? `Ended ${fmtTime(t.end)}`
                              : ""}
                          </div>
                        </div>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </Card>

        {/* ───────── Daily summary ───────── */}
        <Card className="bg-zinc-900 p-5 text-white">
          <div className="text-sm text-zinc-400">Daily summary</div>
          <div className="mono mt-2 text-4xl font-semibold tracking-tight">
            {fmtDuration(shiftHours)}
          </div>
          <div className="text-xs text-zinc-400">Time on shift</div>
          <div className="mt-5 grid grid-cols-3 gap-3 border-t border-zinc-800 pt-4 text-sm">
            <div>
              <div className="text-xs text-zinc-400">Trips</div>
              <div className="mono mt-0.5 font-semibold">{fmtDuration(tripHours)}</div>
            </div>
            <div>
              <div className="text-xs text-zinc-400">Standby</div>
              <div className="mono mt-0.5 font-semibold">{fmtDuration(standbyHours)}</div>
            </div>
            <div>
              <div className="text-xs text-zinc-400">Breaks</div>
              <div className="mono mt-0.5 font-semibold">
                {fmtDuration((totalBreakMs + (breakStart && !breakEnd ? now.getTime() - breakStart.getTime() : 0)) / 3_600_000)}
              </div>
            </div>
          </div>
        </Card>
      </main>

      {previewPunch && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-4"
          onClick={() => setPreviewPunch(null)}
        >
          <div
            className="w-full max-w-sm overflow-hidden rounded-2xl bg-white"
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
            <div className="space-y-1 p-4">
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

      {selfieFor && (
        <SelfiePunchSheet
          label={selfieFor}
          sites={sites}
          radiusM={SITE_RADIUS_M}
          enforceGeofence={ENFORCE_GEOFENCE}
          employeeId={formattedEmployeeId}
          employeeName={employeeName}
          onCancel={() => setSelfieFor(null)}
          onConfirm={(p) => {
            if (selfieFor === "TIME IN") timeIn(p);
            else if (selfieFor === "BREAK OUT") startBreak(p);
            else if (selfieFor === "BREAK IN") endBreak(p);
            else if (selfieFor === "TIME OUT") timeOut(p);
            setSelfieFor(null);
          }}
        />
      )}
    </>
  );
}