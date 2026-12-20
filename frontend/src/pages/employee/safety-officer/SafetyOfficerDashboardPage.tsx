import { useEffect, useState, useCallback, useMemo } from "react";
import { toast } from "react-toastify";
import PageShell from "../../../components/common/PageShell";
import {
  Badge,
  Card,
  Icon,
  Input,
  Select,
  Button,
} from "../../../components/common/ui";
import { DatePicker } from "../../../components/common/DatePicker";
import employeeService from "../../../services/employee.service";
import dtrService, { type DTRPunchResponse } from "../../../services/dtr.service";
import { addDays, dayName, formatClock } from "../../../services/admin.timesheet.service";
import type { Punch } from "../../../components/common/SelfiePunchSheet";
import type { Employee } from "../../../types/employee.types";

/** Numeric month/day of an ISO date, e.g. "12/14" (same as AdminTimesheetPage) */
const fmtMD = (iso: string) => {
  const d = new Date(`${iso}T00:00:00`);
  return `${d.getMonth() + 1}/${d.getDate()}`;
};

/** Local calendar day (YYYY-MM-DD) of a punch timestamp */
const localDateKey = (iso: string): string => {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

/** Business day a punch belongs to: work_date from the backend (overnight
 * shifts keep one work_date), falling back to the local day of the punch */
const punchDayKey = (p: DTRPunchResponse): string => p.workDate ?? localDateKey(p.iso);

type WorkerStatus = "on_site" | "off_site" | "late" | "absent" | "on_break";

/** Tab identifiers for the dashboard */
type DashboardTab = "overview" | "weekly-dtr";

type StatusConfig = {
  tone: "emerald" | "blue" | "orange" | "rose" | "zinc" | "amber";
  label: string;
};

type WorkerWithStatus = Employee & {
  current_status: WorkerStatus;
  has_active_shift?: boolean;
  break_out_time?: string;
  break_in_time?: string;
  time_in?: string;
  time_out?: string;
  /** Day aggregation for the selected date (null = no punches that day) */
  day?: DayLite | null;
};

type PunchAction = "time_in" | "break_out" | "break_in" | "time_out";

/** Compute current week's Monday and Sunday as ISO strings (local dates) */
const getCurrentWeekRange = (): { start: string; end: string } => {
  const today = new Date();
  const day = today.getDay(); // 0 = Sun, 1 = Mon, ... 6 = Sat
  const diff = day === 0 ? -6 : 1 - day; // Monday offset
  const monday = new Date(today);
  monday.setDate(today.getDate() + diff);
  monday.setHours(0, 0, 0, 0);
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  const start = `${monday.getFullYear()}-${String(monday.getMonth() + 1).padStart(2, "0")}-${String(monday.getDate()).padStart(2, "0")}`;
  const end = `${sunday.getFullYear()}-${String(sunday.getMonth() + 1).padStart(2, "0")}-${String(sunday.getDate()).padStart(2, "0")}`;
  return { start, end };
};

/* -------------------------------------------------------------------------- */
/* Design tokens mirrored from EmployeeDTRPage (employee-like punch flow)      */
/* -------------------------------------------------------------------------- */

const BTN_BASE =
  "inline-flex h-12 sm:h-14 w-full items-center justify-center gap-2 rounded-xl px-4 text-sm sm:text-base font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-800/40 focus-visible:ring-offset-2 disabled:cursor-not-allowed touch-manipulation";

const BTN_PRIMARY =
  "bg-blue-800 text-white shadow-sm hover:bg-blue-900 active:bg-blue-950 disabled:bg-zinc-200 disabled:text-zinc-400 disabled:shadow-none";

const BTN_SECONDARY =
  "border border-zinc-300 bg-white text-zinc-800 shadow-sm hover:bg-zinc-50 active:bg-zinc-100 disabled:border-zinc-200 disabled:bg-zinc-50 disabled:text-zinc-400 disabled:shadow-none";

const ACTION_META: Record<PunchAction, { label: string; verb: string; icon: string; accent: string }> = {
  time_in: { label: "TIME IN", verb: "Time in", icon: "fa-sign-in-alt", accent: "bg-blue-800" },
  break_out: { label: "BREAK OUT", verb: "Break out", icon: "fa-mug-hot", accent: "bg-amber-500" },
  break_in: { label: "BREAK IN", verb: "Break in", icon: "fa-play", accent: "bg-amber-500" },
  time_out: { label: "TIME OUT", verb: "Time out", icon: "fa-sign-out-alt", accent: "bg-zinc-500" },
};

/** Ticking clock used inside the punch modal — keeps the preview time live while the modal stays open */
function ModalClock() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="mt-4 text-center">
      <div className="text-xs font-medium uppercase tracking-wide text-zinc-500">Current time</div>
      <div className="mono mt-1 text-4xl font-semibold tracking-tight text-zinc-900">
        {now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
      </div>
      <p className="mt-1 text-sm text-zinc-500">
        {now.toLocaleDateString([], {
          weekday: "long",
          year: "numeric",
          month: "long",
          day: "numeric",
        })}
      </p>
    </div>
  );
}

export default function SafetyOfficerDashboardPage() {
  const [workers, setWorkers] = useState<WorkerWithStatus[]>([]);
  const [search, setSearch] = useState("");
  const [siteFilter, setSiteFilter] = useState("All Sites");
  const [sites, setSites] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  // Compute today's date (the overview is a daily view)
  const { start: todayIso } = useMemo(() => {
    const t = new Date();
    return { start: `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}` };
  }, []);

  // Selected date for the overview (defaults to today)
  const [selectedDate, setSelectedDate] = useState<string>(todayIso);

  // Data-loading flag — shown only in the empty state so existing rows stay
  // visible and refresh in place (same behavior as the Weekly DTR tab)
  const [refreshing, setRefreshing] = useState(false);

  // Punch modal state
  const [selectedWorker, setSelectedWorker] = useState<WorkerWithStatus | null>(null);
  const [activeAction, setActiveAction] = useState<PunchAction | null>(null);
  const [showPunchModal, setShowPunchModal] = useState(false);
  const [punching, setPunching] = useState(false);

  // Per-worker details modal (day-by-day breakdown for the selected date's week)
  const [detailsWorker, setDetailsWorker] = useState<WorkerWithStatus | null>(null);

  // Mount-only: load initial workers and sites
  useEffect(() => {
    fetchWorkersData(todayIso).then(() => fetchSites());
  }, []); // Mount only

  /** Latest status across the week containing the given date (open shift wins over a closed one) */
  const determineStatus = (punches: DTRPunchResponse[], dateIso: string): WorkerStatus => {
    // The Monday of the week containing the selected date
    const base = new Date(`${dateIso}T00:00:00`);
    const dow = base.getDay();
    base.setDate(base.getDate() + (dow === 0 ? -6 : 1 - dow));
    const weekStartStr = `${base.getFullYear()}-${String(base.getMonth() + 1).padStart(2, "0")}-${String(base.getDate()).padStart(2, "0")}`;
    const weekEndStr = addDays(weekStartStr, 6);

    // Punches within that Monday–Sunday window
    const weekPunches = punches.filter((p) => {
      if (!p.iso) return false;
      const punchDate = punchDayKey(p);
      return punchDate >= weekStartStr && punchDate <= weekEndStr;
    });

    if (weekPunches.length === 0) return "absent";

    // Group punches by local day, newest day that has punches wins
    const byDay = new Map<string, DTRPunchResponse[]>();
    for (const p of weekPunches) {
      if (!p.iso) continue;
      const key = punchDayKey(p);
      const list = byDay.get(key);
      if (list) list.push(p);
      else byDay.set(key, [p]);
    }
    const dayKeys = [...byDay.keys()].sort();

    // Walk days oldest→newest; the most recent day with an open shift (TIME IN
    // without TIME OUT) sets the live status; otherwise the latest day decides.
    let status: WorkerStatus = "absent";
    for (const key of dayKeys) {
      const dayPunches = byDay.get(key)!;
      const sorted = [...dayPunches].sort(
        (a, b) => new Date(a.iso!).getTime() - new Date(b.iso!).getTime(),
      );
      const timeIn = sorted.find((p) => p.label === "TIME IN");
      const timeOut = sorted.find((p) => p.label === "TIME OUT");
      const breakOut = sorted.find((p) => p.label === "BREAK OUT");
      const breakIn = sorted.find((p) => p.label === "BREAK IN");

      if (!timeIn) continue; // day with only stray punches — keep prior status

      if (!timeOut) {
        // Open shift on this day — this is the live status
        if (breakOut && !breakIn) return "on_break";
        const hour = new Date(timeIn.iso!).getHours();
        const min = new Date(timeIn.iso!).getMinutes();
        return hour > 8 || (hour === 8 && min > 30) ? "late" : "on_site";
      }

      // Closed shift — remember it as a fallback
      status = "off_site";
    }

    return status;
  };

  const getStatusConfig = (status: WorkerStatus): StatusConfig => {
    switch (status) {
      case "on_site": return { tone: "emerald", label: "On Site" };
      case "on_break": return { tone: "blue", label: "On Break" };
      case "off_site": return { tone: "blue", label: "Off Site" };
      case "late": return { tone: "orange", label: "Late" };
      case "absent": return { tone: "rose", label: "Absent" };
    }
  };

  const getActionConfig = (action: PunchAction, status: WorkerStatus) => {
    switch (action) {
      case "time_in":
        return {
          label: "Time In",
          canPerform: status === "absent" || status === "off_site",
          icon: "fa-sign-in-alt",
          color: "emerald" as const
        };
      case "break_out":
        return {
          label: "Break Out",
          canPerform: status === "on_site",
          icon: "fa-coffee",
          color: "amber" as const
        };
      case "break_in":
        return {
          label: "Break In",
          canPerform: status === "on_break",
          icon: "fa-coffee",
          color: "emerald" as const
        };
      case "time_out":
        return {
          label: "Time Out",
          canPerform: status === "on_site" || status === "on_break" || status === "late",
          icon: "fa-sign-out-alt",
          color: "rose" as const
        };
    }
  };

  const filteredWorkers = workers.filter((w) => {
    const matchesSearch = w.full_name.toLowerCase().includes(search.toLowerCase()) ||
                          w.employee_id.toLowerCase().includes(search.toLowerCase());
    const matchesSite = siteFilter === "All Sites" || w.site === siteFilter;
    return matchesSearch && matchesSite;
  });

  // Calculate stats from actual data
  const onSiteCount = filteredWorkers.filter(w => w.current_status === "on_site").length;
  const onBreakCount = filteredWorkers.filter(w => w.current_status === "on_break").length;
  const lateCount = filteredWorkers.filter(w => w.current_status === "late").length;
  const absentCount = filteredWorkers.filter(w => w.current_status === "absent").length;

  const [tab, setTab] = useState<DashboardTab>("overview");

  /** Fetch workers data for the given date (its Mon–Sun week is used for statuses) */
  const fetchWorkersData = useCallback(async (date: string): Promise<WorkerWithStatus[]> => {
    setRefreshing(true);
    try {
      // Get safety officers' assigned workers
      const assignedWorkers = await employeeService.getSafetyWorkers();

      // Punches for the week containing the date, per worker
      const base = new Date(`${date}T00:00:00`);
      const dow = base.getDay();
      base.setDate(base.getDate() + (dow === 0 ? -6 : 1 - dow));
      const weekStartStr = `${base.getFullYear()}-${String(base.getMonth() + 1).padStart(2, "0")}-${String(base.getDate()).padStart(2, "0")}`;
      const weekEndStr = addDays(weekStartStr, 6);

      const workerPunches: Record<string, DTRPunchResponse[]> = {};

      for (const worker of assignedWorkers) {
        try {
          const punches = await dtrService.getPunches(
            { start: weekStartStr, end: weekEndStr },
            worker.employee_id,
          );
          workerPunches[worker.employee_id] = punches;
        } catch (err) {
          workerPunches[worker.employee_id] = [];
        }
      }

      // Build worker list with DTR status from punches
      const workerWithStatus = assignedWorkers.map((worker) => {
        const punches = workerPunches[worker.employee_id] || [];
        const status = determineStatus(punches, date);

        // Aggregate the selected date's punches for the table + details modal
        const baseDate = new Date(`${date}T00:00:00`);
        const key = `${baseDate.getFullYear()}-${String(baseDate.getMonth() + 1).padStart(2, "0")}-${String(baseDate.getDate()).padStart(2, "0")}`;
        const dayPunches = punches.filter((p) => punchDayKey(p) === key);

        const timeInPunch = dayPunches.find((p) => p.label === "TIME IN");
        const breakOutPunch = dayPunches.find((p) => p.label === "BREAK OUT");
        const breakInPunch = dayPunches.find((p) => p.label === "BREAK IN");
        const timeOutPunch = dayPunches.find((p) => p.label === "TIME OUT");

        return {
          ...worker,
          current_status: status,
          has_active_shift: !!timeInPunch && !timeOutPunch,
          break_out_time: breakOutPunch?.iso,
          break_in_time: breakInPunch?.iso,
          time_in: timeInPunch?.iso,
          time_out: timeOutPunch?.iso,
          day: dayPunches.length > 0 ? buildDay(dayPunches) : emptyDay(key),
        } as WorkerWithStatus;
      });

      setWorkers(workerWithStatus);
      return workerWithStatus;
    } catch (err: any) {
      setError(err.message || "Failed to load dashboard data");
      return [];
    } finally {
      setRefreshing(false);
    }
  }, []);
  // inside the modal, and only then does the confirmation step appear
  const handlePunchAction = (worker: WorkerWithStatus) => {
    setSelectedWorker(worker);
    setActiveAction(null);
    setShowPunchModal(true);
  };

  /** Fetch and set sites - used for initial load and after fetching workers */
  const fetchSites = useCallback(async () => {
    const sitesData = await dtrService.getSitesForCurrentUser().catch(() => ({ sites: [] }));
    setSites(sitesData.sites.map((s: { name: string }) => s.name));
  }, []);

  const closePunchModal = useCallback(() => {
    setShowPunchModal(false);
    setSelectedWorker(null);
    setActiveAction(null);
  }, []);

  /**
   * Save the punch. The modal STAYS OPEN: after the refresh, selectedWorker is
   * replaced with the fresh row so the action buttons flip to the next phase
   * (Time in -> Break out + Time out side by side, etc.).
   */
  const performPunch = async (action: PunchAction) => {
    if (!selectedWorker || punching) return;

    const meta = ACTION_META[action];
    setPunching(true);
    try {
      const punchPayload: Punch = {
        label: meta.label,
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        iso: new Date().toISOString(),
        lat: 0,
        lng: 0,
        accuracy: 10,
        siteName: selectedWorker.site || null,
        distance: 0,
        withinSite: true,
        employeeId: selectedWorker.employee_id,
        employeeName: selectedWorker.full_name,
        fullLocation: selectedWorker.site || "Safety Office",
      };

      await dtrService.submitPunch(punchPayload);
      toast.success(
        `${meta.verb} recorded for ${selectedWorker.full_name}${
          selectedWorker.site ? ` — ${selectedWorker.site}` : ""
        }`
      );

      // Refresh and keep the modal open on the next phase
      const fresh = await fetchWorkersData(selectedDate);
      const updated = fresh.find((w: WorkerWithStatus) => w.id === selectedWorker.id) || null;
      setActiveAction(null);
      setSelectedWorker(updated);
    } catch (err: any) {
      toast.error(err.message || "Failed to submit punch");
    } finally {
      setPunching(false);
    }
  };

  /** Confirm punch: modal shows punch confirmation details and a confirm/cancel button */
  const ConfirmationOverlay = () => {
    if (!showPunchModal || !selectedWorker || !activeAction) return null;
    const meta = ACTION_META[activeAction];
    const actionLabel = meta.verb;
    const workerName = selectedWorker.full_name;
    const employeeId = selectedWorker.employee_id;

    return (
      <div
        className="fixed inset-0 z-[65] flex items-center justify-center bg-black/70"
        onClick={() => setActiveAction(null)}
        role="dialog"
        aria-modal="true"
        aria-label={`Confirm ${actionLabel} for ${workerName}`}
      >
        <div
          className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-xl"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="px-6 pt-6 pb-4">
            <h2 className="text-xl font-semibold text-zinc-900">Confirm {meta.verb}</h2>
            <p className="mt-2 text-sm text-zinc-600">
              Are you sure you want to <strong>{actionLabel.toLowerCase()}</strong> for <strong>{workerName}</strong>
              {employeeId ? ` (ID: ${employeeId})` : ""}?
            </p>
          </div>

          <div className="flex justify-end gap-3 border-t border-zinc-200 bg-zinc-50 px-6 py-4">
            <button
              type="button"
              onClick={() => setActiveAction(null)}
              disabled={punching}
              className="inline-flex h-10 items-center justify-center rounded-lg border border-zinc-300 bg-white px-4 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-50 active:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => performPunch(activeAction)}
              disabled={punching}
              className="inline-flex h-10 items-center justify-center rounded-lg bg-blue-800 px-4 text-sm font-medium text-white transition-colors hover:bg-blue-900 active:bg-blue-950 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {punching ? (
                <svg className="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
              ) : (
                `Confirm ${meta.verb}`
              )}
            </button>
          </div>
        </div>
      </div>
    );
  };

  /** Phase-based action grid — confirmation is handled by the overlay above it */
  const PunchActionGrid = () => {
    const actions = getAvailableActions(selectedWorker!);
    return (
      <div className={`mt-5 grid gap-3 ${actions.length > 1 ? "grid-cols-2" : ""}`}>
        {actions.map((action) => {
          const cfg = getActionConfig(action, selectedWorker!.current_status);
          return (
            <button
              key={action}
              type="button"
              onClick={() => setActiveAction(action)}
              disabled={punching}
              className={`${BTN_BASE} ${cfg.color === "emerald" ? BTN_PRIMARY : BTN_SECONDARY}`}
            >
              <Icon name={cfg.icon} />
              {cfg.label}
            </button>
          );
        })}
      </div>
    );
  };

  // Get available actions for a worker (drives both the table and the modal)
  const getAvailableActions = (worker: WorkerWithStatus): PunchAction[] => {
    const actions: PunchAction[] = [];
    const status = worker.current_status;

    if (status === "absent" || status === "off_site") {
      actions.push("time_in");
    }
    // "late" means an open shift started after 8:30 — same options as on_site
    if (status === "on_site" || status === "late") {
      actions.push("break_out", "time_out");
    }
    if (status === "on_break") {
      actions.push("break_in", "time_out");
    }

    return actions;
  };

  if (error) {
    return (
      <PageShell>
        <div className="py-12 text-center text-rose-600">{error}</div>
      </PageShell>
    );
  }

  return (
    <PageShell>
      {/* Tab bar — Overview / Weekly DTR */}
      <div className="mb-6 flex gap-2">
        <Button
          className={
            tab === "overview"
              ? "bg-zinc-900 text-white"
              : "border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50"
          }
          onClick={() => setTab("overview")}
        >
          <Icon name="fa-users" className="mr-2" />
          Overview
        </Button>
        <Button
          className={
            tab === "weekly-dtr"
              ? "bg-zinc-900 text-white"
              : "border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50"
          }
          onClick={() => setTab("weekly-dtr")}
        >
          <Icon name="fa-calendar-week" className="mr-2" />
          Weekly DTR
        </Button>
      </div>

      {tab === "overview" && (
        <>
      <div className="mb-6 grid gap-4 md:grid-cols-4">
        <Card className="bg-zinc-900 p-6 text-white">
          <div className="text-xs uppercase tracking-widest text-zinc-400">
            On-Site Now
          </div>
          <div className="mt-3 text-4xl font-bold">{onSiteCount}</div>
          <p className="mt-2 text-sm text-zinc-400">
            On break: {onBreakCount}
          </p>
           </Card>
        <Card className="p-6">
          <div className="flex justify-between">
            <div>
              <div className="text-xs uppercase tracking-widest text-zinc-400">
                Late
              </div>
              <div className="mt-3 text-4xl font-bold text-orange-600">{lateCount}</div>
            </div>
            <Icon name="fa-clock" className="text-xl text-orange-400" />
          </div>
        </Card>
        <Card className="p-6">
          <div className="flex justify-between">
            <div>
              <div className="text-xs uppercase tracking-widest text-zinc-400">
                Off Site
              </div>
              <div className="mt-3 text-4xl font-bold text-blue-600">
                {filteredWorkers.filter(w => w.current_status === "off_site").length}
              </div>
            </div>
            <Icon name="fa-door-open" className="text-xl text-blue-400" />
          </div>
        </Card>
        <Card className="p-6">
          <div className="flex justify-between">
            <div>
              <div className="text-xs uppercase tracking-widest text-zinc-400">
                Missing / Absent
              </div>
              <div className="mt-3 text-4xl font-bold text-rose-600">{absentCount}</div>
            </div>
            <Icon name="fa-user-xmark" className="text-xl text-rose-400" />
          </div>
        </Card>
      </div>

      <Card className="mb-6 p-5">
        <div className="grid gap-3 md:grid-cols-[1fr_auto_auto]">
          <Input
            placeholder="Search worker..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <DatePicker
            mode="date"
            value={selectedDate}
            onChange={async (iso) => {
              setSelectedDate(iso);
              // Refresh table only, not full page
              await fetchWorkersData(iso);
            }}
            placeholder="Select date"
            min="2024-01-01"
            className="w-56"
          />
          <Select value={siteFilter} onChange={(e) => setSiteFilter(e.target.value as string)}>
            <option>All Sites</option>
            {sites.map((site) => (
              <option key={site} value={site}>{site}</option>
            ))}
          </Select>
        </div>
      </Card>

      <Card className="overflow-hidden">
      <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="bg-zinc-50 text-[10px] uppercase tracking-widest text-zinc-400">
          <tr>
            <th className="px-5 py-3">Worker</th>
            <th>Site / Location</th>
            <th>Position</th>
            <th>Time In</th>
            <th>Time Out</th>
            <th>Hours</th>
            <th>Break Status</th>
            <th>Status</th>
            <th className="px-5 py-3 text-right">Actions</th>
          </tr>
        </thead>
        <tbody>
            {filteredWorkers.map((worker) => {
              const status = getStatusConfig(worker.current_status);
              const actions = getAvailableActions(worker);
              return (
                <tr key={worker.id} className="border-t border-zinc-100">
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-2">
                      {worker.full_name}
                      {worker.employee_id && <span className="text-xs text-zinc-400">({worker.employee_id})</span>}
                    </div>
                  </td>
                  <td className="px-5 py-4">{worker.site || "-"}</td>
                  <td className="px-5 py-4">{worker.position || "-"}</td>
                  <td className="px-5 py-4 mono">
                    {formatClock(worker.time_in)}
                    {worker.has_active_shift && (
                      <span className="ml-1 text-[10px] font-medium uppercase text-emerald-600">Open</span>
                    )}
                  </td>
                  <td className="px-5 py-4 mono">{formatClock(worker.time_out)}</td>
                  <td className="px-5 py-4 mono">
                    {worker.day?.timeIn ? (
                      <>
                        {worker.day.hours.toFixed(1)}
                        {worker.day.overtime > 0 && (
                          <span className="ml-1 text-[10px] font-medium uppercase text-orange-600">
                            +{worker.day.overtime.toFixed(1)} OT
                          </span>
                        )}
                      </>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="px-5 py-4">
                    {worker.break_out_time && !worker.break_in_time && (
                      <span className="text-xs text-amber-600">Out @ {new Date(worker.break_out_time).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                    )}
                    {worker.break_in_time && (
                      <span className="text-xs text-emerald-600">In @ {new Date(worker.break_in_time).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                    )}
                    {!worker.break_out_time && !worker.break_in_time && <span className="text-xs text-zinc-400">—</span>}
                  </td>
                  <td className="px-5 py-4">
                    <Badge tone={status.tone}>{status.label}</Badge>
                  </td>
                  <td className="px-5 py-4 text-right">
                    <div className="flex gap-2 justify-end">
                      <Button
                        className="!p-1 !text-sm"
                        onClick={() => setDetailsWorker(worker)}
                        title="View details"
                      >
                        <Icon name="fa-eye" />
                      </Button>
                      {actions.map((action) => {
                        const cfg = getActionConfig(action, worker.current_status);
                        return (
                          <Button
                            key={action}
                            className="!p-1 !text-sm"
                            onClick={() => handlePunchAction(worker)}
                            title={cfg.label}
                          >
                            <Icon name={cfg.icon} />
                          </Button>
                        );
                      })}
                    </div>
                  </td>
                </tr>
              );
            })}
            {filteredWorkers.length === 0 && (
              <tr>
                <td colSpan={9} className="py-8 text-center text-zinc-400">
                  {refreshing ? "Loading workers…" : "No workers found"}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      </Card>
        </>
      )}

      {tab === "weekly-dtr" && <WeeklyDTRTab />}

      {/* Per-worker day details modal — reuses the Weekly DTR table renderer */}
      {detailsWorker && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-4"
          onClick={() => setDetailsWorker(null)}
          role="dialog"
          aria-modal="true"
          aria-label={`DTR details for ${detailsWorker.full_name}`}
        >
          <div
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 flex items-start justify-between gap-4 border-b border-zinc-100 bg-white px-5 py-4">
              <div>
                <div className="text-sm font-semibold text-zinc-900">
                  {detailsWorker.full_name}
                  {detailsWorker.employee_id && (
                    <span className="ml-2 text-xs font-normal text-zinc-400">({detailsWorker.employee_id})</span>
                  )}
                </div>
                <div className="mt-0.5 text-xs text-zinc-500">
                  {detailsWorker.site || "No site"} · {dayName(selectedDate)} {fmtMD(selectedDate)}
                </div>
              </div>
              <Button className="!p-1 !text-sm" onClick={() => setDetailsWorker(null)} title="Close">
                <Icon name="fa-times" />
              </Button>
            </div>
            <div className="p-5">
              {detailsWorker.day?.timeIn ? (
                <WorkerDTRTable
                  row={
                    {
                      employee: detailsWorker,
                      days: [detailsWorker.day],
                      regularHours: Math.round((detailsWorker.day.hours - detailsWorker.day.overtime) * 100) / 100,
                      overtimeHours: detailsWorker.day.overtime,
                      nightHours: detailsWorker.day.nightHours,
                      totalHours: detailsWorker.day.hours,
                      daysPresent: 1,
                      daysLate: detailsWorker.day.late ? 1 : 0,
                      flaggedCount: detailsWorker.day.flagged ? 1 : 0,
                      status: "Complete",
                    } as WeeklyRow
                  }
                />
              ) : (
                <div className="py-8 text-center text-sm text-zinc-400">
                  No punches recorded for this date.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Punch flow modal — like the employee DTR punch sheet but without selfie */}
      {showPunchModal && selectedWorker && (
        <div
          className="fixed inset-0 z-[60] flex items-end justify-center bg-black/70 sm:items-center sm:p-4"
          onClick={punching ? undefined : closePunchModal}
          role="dialog"
          aria-modal="true"
          aria-label="Punch action modal"
        >
          <div
            className="w-full max-w-md overflow-hidden rounded-t-2xl bg-white shadow-xl sm:rounded-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header — action accent + close only (no confirmation button) */}
            {activeAction ? (
              <div className="flex items-center justify-between gap-3 px-5 pt-5 sm:px-6">
                <div className="flex items-center gap-3">
                  <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white ${ACTION_META[activeAction].accent}`}
                  >
                    <Icon name={ACTION_META[activeAction].icon} />
                  </span>
                  <div>
                    <h2 className="text-lg font-semibold text-zinc-900">{ACTION_META[activeAction].verb}</h2>
                    <p className="text-xs text-zinc-500">Confirm below to record this punch</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={closePunchModal}
                  disabled={punching}
                  aria-label="Close"
                  className="rounded-lg p-2 text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-600 disabled:opacity-50"
                >
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            ) : (
              <div className="px-5 pt-5 sm:px-6">
                <h2 className="text-lg font-semibold text-zinc-900">Punch Actions</h2>
                <p className="text-xs text-zinc-500">Select an action for {selectedWorker.full_name}</p>
              </div>
            )}

            <div className="px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4 sm:px-6">
              {/* Worker being punched for */}
              <div className="rounded-xl bg-zinc-50 px-4 py-3">
                <div className="text-xs font-medium uppercase tracking-wider text-zinc-400">
                  Worker
                </div>
                <div className="mt-1 flex items-baseline justify-between gap-3">
                  <span className="truncate text-sm font-semibold text-zinc-900">
                    {selectedWorker.full_name}
                  </span>
                  <span className="mono shrink-0 text-xs text-zinc-500">
                    {selectedWorker.employee_id}
                  </span>
                </div>
                {selectedWorker.site && (
                  <div className="mt-0.5 text-xs text-zinc-500">{selectedWorker.site}</div>
                )}
              </div>

              {/* Time/Date display */}
              <ModalClock />

              {/* Audit notice */}
              <div className="mt-4 flex items-start gap-2 rounded-xl bg-blue-50 px-3 py-2.5 text-xs text-blue-800">
                <Icon name="fa-user-shield" className="mt-0.5 shrink-0" />
                <span>
                  No selfie photo required — recorded on behalf of the worker. You are logged as
                  the officer who made this punch.
                </span>
              </div>

              {/* Punch action buttons (phase-based grid) */}
              <div className="mt-5">
                <PunchActionGrid />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation overlay shown after user stages an action */}
      {activeAction && selectedWorker && <ConfirmationOverlay />}
    </PageShell>
  );
}

/* -------------------------------------------------------------------------- */
/* Weekly DTR tab — read-only weekly summary for the safety officer's workers  */
/* -------------------------------------------------------------------------- */

/** Hours per day before overtime kicks in (same as AdminTimesheetPage) */
const STANDARD_HOURS = 8;
/** Clock-ins after this hour (24h) count as late (same as AdminTimesheetPage) */
const LATE_AFTER = 9;

const round2 = (n: number) => Math.round(n * 100) / 100;

/** Worked hours between two ISO timestamps */
const hoursBetween = (aISO: string, bISO: string) =>
  (new Date(bISO).getTime() - new Date(aISO).getTime()) / 3_600_000;

const midnightOf = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

const NIGHT_START_MIN = 22 * 60; // 22:00
const NIGHT_END_MIN = 6 * 60; // 06:00

/** Minutes of [aMs, bMs) that fall inside the [wStartMs, wEndMs) window */
function overlapMin(aMs: number, bMs: number, wStartMs: number, wEndMs: number): number {
  return Math.max(0, Math.min(bMs, wEndMs) - Math.max(aMs, wStartMs)) / 60_000;
}

/**
 * Night-differential hours (22:00–06:00) worked over [tin, tout), minus any
 * night minutes inside [breakOut, breakIn). Mirrors admin timesheet logic.
 */
function calculateNightHours(
  tin: string,
  tout: string,
  breakOut?: string | null,
  breakIn?: string | null,
): number {
  const tinMs = new Date(tin).getTime();
  const toutMs = new Date(tout).getTime();
  if (toutMs <= tinMs) return 0;

  const msInDay = 86_400_000;
  const firstDay = midnightOf(new Date(tinMs)) - msInDay;
  const lastDay = midnightOf(new Date(toutMs - 1));
  const windowCount = Math.round((lastDay - firstDay) / msInDay) + 1;

  let nightMinutes = 0;
  let breakNightMinutes = 0;

  for (let i = 0; i < windowCount; i++) {
    const dayMs = firstDay + i * msInDay;
    const wStart = dayMs + NIGHT_START_MIN * 60_000;
    const wEnd = dayMs + msInDay + NIGHT_END_MIN * 60_000;

    nightMinutes += overlapMin(tinMs, toutMs, wStart, wEnd);
    if (breakOut && breakIn) {
      const bOutMs = new Date(breakOut).getTime();
      const bInMs = new Date(breakIn).getTime();
      if (bInMs > bOutMs) {
        breakNightMinutes += overlapMin(bOutMs, bInMs, wStart, wEnd);
      }
    }
  }

  return Math.max(0, nightMinutes - breakNightMinutes) / 60;
}

/** One worked interval within a day (TIME IN opens a stint that owns following breaks / TIME OUT) */
type StintLite = {
  tin: string | null;
  tout: string | null;
  breakOut: string | null;
  breakIn: string | null;
  hours: number;
  nightHours: number;
  late: boolean;
  inProgress: boolean;
  flagged: boolean;
};

/** One employee's local-day aggregation of their week's punches */
type DayLite = {
  date: string;
  stints: StintLite[];
  timeIn: string | null;
  timeOut: string | null;
  breakOut: string | null;
  breakIn: string | null;
  hours: number;
  overtime: number;
  nightHours: number;
  late: boolean;
  flagged: boolean;
  inProgress: boolean;
};

/** One employee's full week, computed from raw punches */
type WeeklyRow = {
  employee: Employee;
  days: DayLite[];
  regularHours: number;
  overtimeHours: number;
  nightHours: number;
  totalHours: number;
  daysPresent: number;
  daysLate: number;
  flaggedCount: number;
  status: "Complete" | "Pending" | "Flagged" | "No Record";
};

/** Pair a worker's punches for one local day into stints and totals (same rules as admin) */
function buildDay(punches: DTRPunchResponse[]): DayLite {
  const date = new Date(punches[0].iso);
  const dateStr = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

  const stints: StintLite[] = [];
  let cur: StintLite | null = null;

  // A punch is flagged when it was off-site AND hasn't been approved by an admin
  const isFlagged = (p: DTRPunchResponse) =>
    p.withinSite === false && p.reviewStatus !== "approved";

  for (const p of punches) {
    const label = (p.label || "").toUpperCase();
    if (label === "TIME IN") {
      if (cur) stints.push(cur); // previous stint never closed
      cur = {
        tin: p.iso,
        tout: null,
        breakOut: null,
        breakIn: null,
        hours: 0,
        nightHours: 0,
        late: false,
        inProgress: true,
        flagged: isFlagged(p),
      };
    } else if (label === "TIME OUT") {
      if (cur) {
        cur.tout = p.iso;
        cur.inProgress = false;
        if (isFlagged(p)) cur.flagged = true;
        stints.push(cur);
        cur = null;
      }
      // TIME OUT before any TIME IN is ignored
    } else if (label === "BREAK OUT") {
      if (cur) {
        cur.breakOut = p.iso;
        if (isFlagged(p)) cur.flagged = true;
      }
    } else if (label === "BREAK IN") {
      if (cur) {
        cur.breakIn = p.iso;
        if (isFlagged(p)) cur.flagged = true;
      }
    }
  }
  if (cur) stints.push(cur); // open stint at end of day

  for (const s of stints) {
    if (s.tin && s.tout) {
      let worked = hoursBetween(s.tin, s.tout);
      if (s.breakOut && s.breakIn) {
        const brk = hoursBetween(s.breakOut, s.breakIn);
        if (brk > 0) worked -= brk;
      }
      s.hours = round2(Math.max(0, worked));
      s.nightHours = round2(calculateNightHours(s.tin, s.tout, s.breakOut, s.breakIn));
      const tinDate = new Date(s.tin);
      s.late = tinDate.getHours() + tinDate.getMinutes() / 60 > LATE_AFTER;
    }
  }

  // Day-level summary uses the first stint's in/out and breaks
  const first = stints[0];
  const timeIn = first?.tin ?? null;
  const timeOut = stints.filter((s) => s.tout).slice(-1)[0]?.tout ?? null;
  const breakOut = first?.breakOut ?? null;
  const breakIn = first?.breakIn ?? null;

  const totalWorked = round2(stints.reduce((sum, s) => sum + s.hours, 0));
  const overtime = round2(Math.max(0, totalWorked - STANDARD_HOURS));

  const tinDate = timeIn ? new Date(timeIn) : null;
  const late = !!tinDate && tinDate.getHours() + tinDate.getMinutes() / 60 > LATE_AFTER;

  return {
    date: dateStr,
    stints,
    timeIn,
    timeOut,
    breakOut,
    breakIn,
    hours: totalWorked,
    overtime,
    nightHours: round2(stints.reduce((sum, s) => sum + s.nightHours, 0)),
    late,
    flagged: stints.some((s) => s.flagged),
    inProgress: stints.some((s) => s.inProgress),
  };
}

/** Status badge tone per week status (same mapping as AdminTimesheetPage) */
const STATUS_TONE: Record<WeeklyRow["status"], "rose" | "amber" | "emerald" | "zinc"> = {
  Flagged: "rose",
  Pending: "amber",
  Complete: "emerald",
  "No Record": "zinc",
};

/** Read-only weekly DTR view for safety officers — same UI as AdminTimesheetPage */
function WeeklyDTRTab() {
  const { start: currentWeekStart } = useMemo(getCurrentWeekRange, []);

  const [weekStart, setWeekStart] = useState<string>(currentWeekStart);

  const [rows, setRows] = useState<WeeklyRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  const loadData = useCallback(async (start: string) => {
    setLoading(true);
    setError(null);
    try {
      const assigned = await employeeService.getSafetyWorkers();

      // Fetch each assigned worker's punches in parallel; a worker's failure
      // only costs their row, not the whole table.
      const punchLists = await Promise.all(
        assigned.map((w) => dtrService.getPunches({ start, end: addDays(start, 6) }, w.employee_id).catch(() => [])),
      );

      const tableRows: WeeklyRow[] = assigned.map((worker, i) => {
        const punches = punchLists[i] || [];

        // Group punches by business day (work_date, same as AdminTimesheetPage)
        const byDay = new Map<string, DTRPunchResponse[]>();
        for (const p of punches) {
          if (!p.iso) continue;
          const key = punchDayKey(p);
          const list = byDay.get(key);
          if (list) list.push(p);
          else byDay.set(key, [p]);
        }

        // Build all 7 Mon–Sun days (empty days render as "—" columns, same as admin)
        const days: DayLite[] = [];
        for (let n = 0; n < 7; n++) {
          const dateStr = addDays(start, n);
          const dayPunches = byDay.get(dateStr);
          days.push(dayPunches ? buildDay(dayPunches) : emptyDay(dateStr));
        }

        const regularHours = round2(days.reduce((sum, d) => sum + d.hours - d.overtime, 0));
        const overtimeHours = round2(days.reduce((sum, d) => sum + d.overtime, 0));
        const nightHours = round2(days.reduce((sum, d) => sum + d.nightHours, 0));
        const daysPresent = days.filter((d) => d.timeIn).length;
        const daysLate = days.filter((d) => d.late).length;

        const flaggedCount = punches.filter(
          (p) => p.withinSite === false && p.reviewStatus !== "approved",
        ).length;

        let status: WeeklyRow["status"];
        if (flaggedCount > 0) status = "Flagged";
        else if (days.some((d) => d.inProgress)) status = "Pending";
        else if (daysPresent > 0) status = "Complete";
        else status = "No Record";

        return {
          employee: worker,
          days,
          regularHours,
          overtimeHours,
          nightHours,
          totalHours: round2(regularHours + overtimeHours),
          daysPresent,
          daysLate,
          flaggedCount,
          status,
        };
      });

      setRows(tableRows);
    } catch (err: any) {
      setError(err?.message || "Failed to load weekly DTR data");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData(currentWeekStart);
  }, [currentWeekStart, loadData]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(
      (r) =>
        r.employee.full_name.toLowerCase().includes(q) ||
        (r.employee.employee_id || "").toLowerCase().includes(q) ||
        (r.employee.department || "").toLowerCase().includes(q),
    );
  }, [rows, query]);

  const totals = useMemo(
    () => ({
      hours: rows.reduce((s, r) => s + r.totalHours, 0),
      ot: rows.reduce((s, r) => s + r.overtimeHours, 0),
      nd: rows.reduce((s, r) => s + r.nightHours, 0),
      flagged: rows.filter((r) => r.flaggedCount > 0).length,
    }),
    [rows],
  );

  if (error) {
    return <div className="py-12 text-center text-rose-600">{error}</div>;
  }

  return (
    <div>
      {/* Controls — same layout as AdminTimesheetPage (minus Export / Approve All) */}
      <Card className="mb-5 flex flex-wrap gap-3 p-4">
        <Input
          className="min-w-64 flex-1"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search worker..."
        />
        <DatePicker
          mode="week"
          value={weekStart}
          onChange={() => {}}
          onWeekChange={async (start) => {
            setWeekStart(start);
            await loadData(start);
          }}
          placeholder="Select week"
          min="2024-01-01"
          className="w-56"
        />
        <Button
          onClick={() => {
            const prev = addDays(weekStart, -7);
            setWeekStart(prev);
            loadData(prev);
          }}
          className="border border-zinc-200 bg-white text-zinc-700"
        >
          <Icon name="fa-chevron-left" className="mr-1" />
          Prev
        </Button>
        <Button
          onClick={() => {
            const next = addDays(weekStart, 7);
            setWeekStart(next);
            loadData(next);
          }}
          className="border border-zinc-200 bg-white text-zinc-700"
        >
          Next
          <Icon name="fa-chevron-right" className="ml-1" />
        </Button>
      </Card>

      {/* Stats — same cards as AdminTimesheetPage */}
      <div className="mb-5 grid gap-3 md:grid-cols-4">
        {[
          ["Total Hours", totals.hours.toFixed(1)],
          ["Overtime", totals.ot.toFixed(1)],
          ["Night Diff", totals.nd.toFixed(1)],
          ["Flagged", totals.flagged.toString()],
        ].map(([label, value]) => (
          <Card key={label} className="p-4">
            <div className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">
              {label}
            </div>
            <div className="mono mt-2 text-2xl font-semibold">{value}</div>
          </Card>
        ))}
      </div>

      {/* Worker cards — expandable, same pattern as AdminTimesheetPage */}
      <div className="space-y-4">
        {filtered.map((r) => (
          <WorkerCard
            key={r.employee.id}
            row={r}
            open={openId === r.employee.id}
            onToggle={() => setOpenId(openId === r.employee.id ? null : r.employee.id)}
          />
        ))}

        {filtered.length === 0 && (
          <Card className="p-8 text-center">
            <Icon name="fa-clock" className="mx-auto mb-2 text-zinc-400" />
            <p className="text-zinc-500">
              {loading
                ? "Loading weekly DTR data…"
                : "No weekly DTR records for this period."}
            </p>
          </Card>
        )}
      </div>
    </div>
  );
}

/** An empty Mon–Sun placeholder day (no punches) */
function emptyDay(date: string): DayLite {
  return {
    date,
    stints: [],
    timeIn: null,
    timeOut: null,
    breakOut: null,
    breakIn: null,
    hours: 0,
    overtime: 0,
    nightHours: 0,
    late: false,
    flagged: false,
    inProgress: false,
  };
}

/** Expandable worker card — mirrors AdminTimesheetPage's EmployeeCard (read-only) */
function WorkerCard({
  row,
  open,
  onToggle,
}: {
  row: WeeklyRow;
  open: boolean;
  onToggle: () => void;
}) {
  return (
    <Card className="overflow-hidden">
      <div
        role="button"
        tabIndex={0}
        onClick={onToggle}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onToggle();
          }
        }}
        className="flex w-full cursor-pointer items-center justify-between p-5 text-left"
      >
        <div>
          <div className="font-bold">{row.employee.full_name}</div>
          <div className="text-xs text-zinc-400">
            {row.employee.employee_id} ·{" "}
            {row.employee.department || row.employee.position || "—"}
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-right">
            <div className="mono font-semibold">{row.totalHours.toFixed(1)} hrs</div>
            <div className="text-xs text-zinc-400">
              incl. {row.overtimeHours.toFixed(1)} OT, {row.nightHours.toFixed(1)} ND
            </div>
          </div>
          <Badge tone={STATUS_TONE[row.status]}>{row.status}</Badge>
          <Icon name={open ? "fa-chevron-up" : "fa-chevron-down"} />
        </div>
      </div>
      {open && <WorkerDTRTable row={row} />}
    </Card>
  );
}

/** Day-by-day grid inside an expanded card — mirrors AdminTimesheetPage's PunchTable (read-only) */
function WorkerDTRTable({ row }: { row: WeeklyRow }) {
  return (
    <div className="border-t border-zinc-100 p-5">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[860px] text-center text-sm">
          <thead className="bg-zinc-50 text-[10px] uppercase tracking-wider text-zinc-400">
            <tr>
              <th className="p-3 text-left">Day</th>
              {row.days.map((d) => (
                <th key={d.date}>
                  {dayName(d.date)}{" "}
                  <span className="font-normal normal-case">[{fmtMD(d.date)}]</span>
                </th>
              ))}
              <th className="border-l border-zinc-200">Regular</th>
              <th>OT</th>
              <th>Night Diff</th>
              <th className="border-l border-zinc-200">Total</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-t border-zinc-100">
              <td className="p-3 text-left font-semibold">Shifts</td>
              {row.days.map((d) => (
                <td key={d.date} className="text-xs">
                  {d.stints.length > 0 ? (
                    <div className="space-y-1">
                      {d.stints.map((s, i) => (
                        <div
                          key={i}
                          className="flex items-center justify-center gap-1"
                          title={
                            `Shift ${i + 1} — in ${formatClock(s.tin)}` +
                            (s.tout ? `, out ${formatClock(s.tout)}` : ", not yet timed out")
                          }
                        >
                          {d.stints.length > 1 && (
                            <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-[9px] font-bold text-zinc-500">
                              {i + 1}
                            </span>
                          )}
                          <span className="flex items-center gap-0.5 rounded-lg bg-zinc-50 px-1.5 py-0.5 font-mono whitespace-nowrap text-zinc-700 ring-1 ring-zinc-200/70">
                            {formatClock(s.tin)}
                            {s.tout && (
                              <>
                                <span className="text-zinc-400">–</span>
                                {formatClock(s.tout)}
                              </>
                            )}
                          </span>
                          {s.inProgress && s.tin && (
                            <span
                              className="rounded-md bg-blue-50 px-1.5 py-0.5 text-[10px] font-semibold text-blue-700"
                              title="Shift still open"
                            >
                              Open
                            </span>
                          )}
                        </div>
                      ))}
                      {d.flagged && (
                        <div className="text-[10px] font-semibold text-amber-600">⚑ off-site</div>
                      )}
                    </div>
                  ) : (
                    <span className="text-zinc-300">—</span>
                  )}
                </td>
              ))}
              <td className="mono border-l border-zinc-200">{row.regularHours.toFixed(1)}</td>
              <td className="mono">{row.overtimeHours.toFixed(1)}</td>
              <td className="mono">{row.nightHours.toFixed(1)}</td>
              <td className="mono border-l border-zinc-200 font-bold">{row.totalHours.toFixed(1)}</td>
            </tr>
            <tr className="border-t border-zinc-100 text-xs text-zinc-500">
              <td className="p-3 text-left font-semibold">Break</td>
              {row.days.map((d) => (
                <td key={d.date} className="text-xs">
                  {d.stints.some((s) => s.breakOut || s.breakIn) ? (
                    <>
                      {d.stints.map((s, i) => (
                        <div key={i}>
                          {s.breakOut || s.breakIn ? (
                            <>
                              {formatClock(s.breakOut)}
                              {s.breakIn && <> – {formatClock(s.breakIn)}</>}
                              {!s.breakIn && s.breakOut && (
                                <span className="ml-1 text-[10px] text-blue-600" title="On break">
                                  ☕
                                </span>
                              )}
                            </>
                          ) : (
                            <span className="text-zinc-300">—</span>
                          )}
                        </div>
                      ))}
                    </>
                  ) : d.timeIn ? (
                    <span className="text-zinc-300">—</span>
                  ) : (
                    <span className="text-zinc-300"></span>
                  )}
                </td>
              ))}
              <td className="border-l border-zinc-200"></td>
              <td></td>
              <td></td>
              <td className="border-l border-zinc-200"></td>
            </tr>
            <tr className="border-t border-zinc-100 text-xs text-zinc-500">
              <td className="p-3 text-left font-semibold">Hours</td>
              {row.days.map((d) => (
                <td key={d.date} className="mono">
                  {d.timeIn
                    ? `${d.hours.toFixed(1)}${d.overtime ? ` +${d.overtime.toFixed(1)}` : ""}`
                    : "—"}
                </td>
              ))}
              <td className="border-l border-zinc-200"></td>
              <td></td>
              <td></td>
              <td className="border-l border-zinc-200"></td>
            </tr>
            <tr className="border-t border-zinc-100 text-xs text-zinc-500">
              <td className="p-3 text-left font-semibold">Late</td>
              {row.days.map((d) => (
                <td key={d.date}>
                  {d.timeIn ? (
                    d.late ? (
                      <span className="text-amber-600" title="Clocked in late">
                        ●
                      </span>
                    ) : (
                      <span className="text-emerald-600" title="On time">
                        ●
                      </span>
                    )
                  ) : (
                    <span className="text-zinc-300">—</span>
                  )}
                </td>
              ))}
              <td className="border-l border-zinc-200"></td>
              <td></td>
              <td></td>
              <td className="border-l border-zinc-200"></td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}