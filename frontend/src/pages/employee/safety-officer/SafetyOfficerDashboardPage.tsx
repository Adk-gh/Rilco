import { useEffect, useState } from "react";
import { useCallback } from "react";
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
import employeeService from "../../../services/employee.service";
import dtrService, { type DTRPunchResponse } from "../../../services/dtr.service";
import type { Punch } from "../../../components/common/SelfiePunchSheet";
import type { Employee } from "../../../types/employee.types";

type WorkerStatus = "on_site" | "off_site" | "late" | "absent" | "on_break";

type StatusConfig = {
  tone: "emerald" | "blue" | "orange" | "rose" | "zinc" | "amber";
  label: string;
};

type WorkerWithStatus = Employee & {
  current_status: WorkerStatus;
  last_punch?: string;
  last_punch_id?: string;
  has_active_shift?: boolean;
  break_out_time?: string;
  break_in_time?: string;
  time_in?: string;
  time_out?: string;
};

type PunchAction = "time_in" | "break_out" | "break_in" | "time_out";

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
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [siteFilter, setSiteFilter] = useState("All Sites");
  const [sites, setSites] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  // Punch modal state
  const [selectedWorker, setSelectedWorker] = useState<WorkerWithStatus | null>(null);
  const [activeAction, setActiveAction] = useState<PunchAction | null>(null);
  const [showPunchModal, setShowPunchModal] = useState(false);
  const [punching, setPunching] = useState(false);

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        // Get safety officers' assigned workers
        const assignedWorkers = await employeeService.getSafetyWorkers();

        // Get punches for today for each worker to determine their status
        const today = new Date().toISOString().split("T")[0];
        const workerPunches: Record<string, DTRPunchResponse[]> = {};

        for (const worker of assignedWorkers) {
          try {
            const punches = await dtrService.getPunches(today, worker.employee_id);
            workerPunches[worker.employee_id] = punches;
          } catch (err) {
            workerPunches[worker.employee_id] = [];
          }
        }

        // Get sites for filter dropdown
        const sitesData = await dtrService.getSitesForCurrentUser().catch(() => ({ sites: [] }));
        setSites(sitesData.sites.map((s: { name: string }) => s.name));

        // Build worker list with DTR status from punches
        const workerWithStatus = assignedWorkers.map((worker) => {
          const punches = workerPunches[worker.employee_id] || [];
          const status = determineStatus(punches, today);
          const timeInPunch = punches.find((p) => p.label === "TIME IN");
          const breakOutPunch = punches.find((p) => p.label === "BREAK OUT");
          const breakInPunch = punches.find((p) => p.label === "BREAK IN");
          const timeOutPunch = punches.find((p) => p.label === "TIME OUT");

          return {
            ...worker,
            current_status: status,
            last_punch: timeOutPunch?.time || breakInPunch?.time || breakOutPunch?.time || timeInPunch?.time || "—",
            last_punch_id: timeOutPunch?.id || breakInPunch?.id || breakOutPunch?.id || timeInPunch?.id,
            has_active_shift: !!timeInPunch && !timeOutPunch,
            break_out_time: breakOutPunch?.iso,
            break_in_time: breakInPunch?.iso,
            time_in: timeInPunch?.iso,
            time_out: timeOutPunch?.iso,
          } as WorkerWithStatus;
        });

        setWorkers(workerWithStatus);
      } catch (err: any) {
        setError(err.message || "Failed to load dashboard data");
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  const determineStatus = (punches: DTRPunchResponse[], today: string): WorkerStatus => {
    // Find punches for today
    const todayPunches = punches.filter((p) => {
      if (!p.iso) return false;
      const punchDate = new Date(p.iso).toISOString().split("T")[0];
      return punchDate === today;
    });

    if (todayPunches.length === 0) return "absent";

    // Sort by punch time
    const sortedPunches = [...todayPunches].sort(
      (a, b) => new Date(a.iso!).getTime() - new Date(b.iso!).getTime()
    );

    // Find TIME IN, BREAK OUT, BREAK IN, TIME OUT
    const timeIn = sortedPunches.find((p) => p.label === "TIME IN");
    const timeOut = sortedPunches.find((p) => p.label === "TIME OUT");
    const breakOut = sortedPunches.find((p) => p.label === "BREAK OUT");
    const breakIn = sortedPunches.find((p) => p.label === "BREAK IN");

    // No TIME IN means no active shift
    if (!timeIn) return "absent";

    // TIME OUT closes the shift
    if (timeOut) return "off_site";

    // On break: has BREAK OUT but no BREAK IN yet
    if (breakOut && !breakIn) return "on_break";

    // Has TIME IN - check if late
    const hour = new Date(timeIn.iso!).getHours();
    const min = new Date(timeIn.iso!).getMinutes();
    if (hour > 8 || (hour === 8 && min > 30)) {
      return "late";
    }

    return "on_site";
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

  // Punch handling: table icon buttons open the modal; the action is picked
  // inside the modal, and only then does the confirmation step appear
  const handlePunchAction = (worker: WorkerWithStatus) => {
    setSelectedWorker(worker);
    setActiveAction(null);
    setShowPunchModal(true);
  };

  const refreshWorkersData = useCallback(async (): Promise<WorkerWithStatus[]> => {
    try {
      // Get safety officers' assigned workers
      const assignedWorkers = await employeeService.getSafetyWorkers();

      // Get punches for today for each worker to determine their status
      const today = new Date().toISOString().split("T")[0];
      const workerPunches: Record<string, DTRPunchResponse[]> = {};

      for (const worker of assignedWorkers) {
        try {
          const punches = await dtrService.getPunches(today, worker.employee_id);
          workerPunches[worker.employee_id] = punches;
        } catch (err) {
          workerPunches[worker.employee_id] = [];
        }
      }

      // Build worker list with DTR status from punches
      const workerWithStatus = assignedWorkers.map((worker) => {
        const punches = workerPunches[worker.employee_id] || [];
        const status = determineStatus(punches, today);
        const timeInPunch = punches.find((p) => p.label === "TIME IN");
        const breakOutPunch = punches.find((p) => p.label === "BREAK OUT");
        const breakInPunch = punches.find((p) => p.label === "BREAK IN");
        const timeOutPunch = punches.find((p) => p.label === "TIME OUT");

        return {
          ...worker,
          current_status: status,
          last_punch: timeOutPunch?.time || breakInPunch?.time || breakOutPunch?.time || timeInPunch?.time || "—",
          last_punch_id: timeOutPunch?.id || breakInPunch?.id || breakOutPunch?.id || timeInPunch?.id,
          has_active_shift: !!timeInPunch && !timeOutPunch,
          break_out_time: breakOutPunch?.iso,
          break_in_time: breakInPunch?.iso,
          time_in: timeInPunch?.iso,
          time_out: timeOutPunch?.iso,
        } as WorkerWithStatus;
      });

      setWorkers(workerWithStatus);
      return workerWithStatus;
    } catch (err: any) {
      setError(err.message || "Failed to refresh data");
      return [];
    }
  }, []);

  const submitPunchToServer = async (punch: Punch) => {
    await dtrService.submitPunch(punch);
  };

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
      const fresh = await refreshWorkersData();
      const updated = fresh.find((w) => w.id === selectedWorker.id) || null;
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

  if (loading) {
    return (
      <PageShell>
        <div className="py-12 text-center">Loading dashboard...</div>
      </PageShell>
    );
  }

  if (error) {
    return (
      <PageShell>
        <div className="py-12 text-center text-rose-600">{error}</div>
      </PageShell>
    );
  }

  return (
    <PageShell>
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
        <div className="grid gap-3 md:grid-cols-[1fr_auto]">
          <Input
            placeholder="Search worker..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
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
        <table className="w-full text-left text-sm">
          <thead className="bg-zinc-50 text-[10px] uppercase tracking-widest text-zinc-400">
            <tr>
              <th className="px-5 py-3">Worker</th>
              <th>Site / Location</th>
              <th>Position</th>
              <th>Time In</th>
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
                    {worker.last_punch || "—"}
                    {worker.time_in && (
                      <div className="text-xs text-zinc-400">Shift: {new Date(worker.time_in).toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" })}</div>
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
                <td colSpan={7} className="py-8 text-center text-zinc-400">
                  No workers found
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </Card>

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