import { useState, useEffect, useCallback, useMemo } from "react";
import PageShell from "../../components/common/PageShell";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import { Badge, Button, Card, Icon, Input } from "../../components/common/ui";
import {
  adminTimesheetService,
  downloadWeekCsv,
  addDays,
  dayName,
  formatClock,
  type EmployeeWeek,
  type PunchPhoto,
} from "../../services/admin.timesheet.service";
import type { TripInfo } from "../../services/admin.timesheet.service";
import dtrService from "../../services/dtr.service";
import TimePicker from "../../components/common/TimePicker";
import DatePicker from "../../components/common/DatePicker";

const fmtShort = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric" });

/** Numeric month/day of an ISO date, e.g. "12/14" */
const fmtMD = (iso: string) => {
  const d = new Date(`${iso}T00:00:00`);
  return `${d.getMonth() + 1}/${d.getDate()}`;
};

/** A flagged punch shown in the review modal */
interface FlaggedPunch {
  id: string;
  employeeName: string;
  date: string; // YYYY-MM-DD
  label: string; // TIME IN / TIME OUT / ...
  time: string; // formatted clock time
  photoUrl: string | null;
  siteName: string | null;
  /** Punch was inserted by an admin override (no selfie/GPS) */
  adminInserted: boolean;
}

/** Target for the admin punch-edit modal — one dtr_punches row (TIME IN or TIME OUT) */
interface PunchEditTarget {
  punchId: string;
  employeeName: string;
  date: string; // YYYY-MM-DD of the punch
  label: "TIME IN" | "TIME OUT";
  currentIso: string; // current punched_at
}

/** Collect all flagged (off-site, unapproved) punches for an employee row */
function collectFlaggedPunches(row: EmployeeWeek): FlaggedPunch[] {
  return row.flaggedPunchIds
    .map((id): FlaggedPunch | null => {
      // find the day and punch details for this id
      for (const day of row.days) {
        if (!day.flaggedIds.includes(id)) continue;
        const photo = row.photos.find((p) => p.id === id);
        if (photo) {
          return {
            id,
            employeeName: row.employee.full_name,
            date: day.date,
            label: photo.label,
            time: photo.time,
            photoUrl: photo.url,
            siteName: null,
            adminInserted: false,
          };
        }
        // No selfie on file — admin-inserted TIME OUTs carry no photo. Their
        // time lives on the day's last (admin-closed) stint.
        const lastStint = day.stints[day.stints.length - 1];
        if (lastStint?.adminClosed && lastStint.timeOut) {
          return {
            id,
            employeeName: row.employee.full_name,
            date: day.date,
            label: "TIME OUT",
            time: formatClock(lastStint.timeOut),
            photoUrl: null,
            siteName: null,
            adminInserted: true,
          };
        }
        return {
          id,
          employeeName: row.employee.full_name,
          date: day.date,
          label: "Punch",
          time: "",
          photoUrl: null,
          siteName: null,
          adminInserted: false,
        };
      }
      return null;
    })
    .filter((p): p is FlaggedPunch => p !== null);
}

/** Monday of the week containing `d`, as YYYY-MM-DD */
function mondayISO(d: Date): string {
  const dow = (d.getDay() + 6) % 7; // 0 = Monday
  const mon = new Date(d.getFullYear(), d.getMonth(), d.getDate() - dow);
  return `${mon.getFullYear()}-${pad(mon.getMonth() + 1)}-${pad(mon.getDate())}`;
}

const pad = (n: number) => String(n).padStart(2, "0");

export default function AdminTimesheetPage() {
  const [weekStart, setWeekStart] = useState(() => mondayISO(new Date()));
  const [rows, setRows] = useState<EmployeeWeek[]>([]);
  const [openId, setOpenId] = useState<string | null>(null);
  const [photoOpenId, setPhotoOpenId] = useState<string | null>(null);
  const [tripsOpenId, setTripsOpenId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [approving, setApproving] = useState(false);

  const weekEnd = useMemo(() => addDays(weekStart, 6), [weekStart]);

  const loadData = useCallback(async (start: string) => {
    const isRefresh = start !== weekStart;
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const data = await adminTimesheetService.getWeekData(start);
      setRows(data.rows);
      // drop expansion if that employee is no longer in the list
      setOpenId((prev) =>
        prev && data.rows.some((r) => r.employee.id === prev) ? prev : null
      );
    } catch (err) {
      setOpenId(null);
      setRows([]);
      setError(err instanceof Error ? err.message : "Failed to load timesheets");
    } finally {
      setRefreshing(false);
      setLoading(false);
    }
  }, [weekStart]);

  useEffect(() => {
    // Initial load on mount
    loadData(weekStart);
    // Fetch sites for safety officer functionality
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(
      (r) =>
        r.employee.full_name.toLowerCase().includes(q) ||
        (r.employee.employee_id || "").toLowerCase().includes(q) ||
        (r.employee.department || "").toLowerCase().includes(q)
    );
  }, [rows, query]);

  const totals = useMemo(
    () => ({
      hours: rows.reduce((s, r) => s + r.totalHours, 0),
      ot: rows.reduce((s, r) => s + r.overtimeHours, 0),
      nd: rows.reduce((s, r) => s + r.nightHours, 0),
      pending: rows.filter((r) => r.status === "Pending" || r.status === "Flagged").length,
      flagged: rows.filter((r) => r.flaggedCount > 0).length,
    }),
    [rows]
  );

  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const [modalPunches, setModalPunches] = useState<FlaggedPunch[]>([]);

  const openStatusModal = (punches: FlaggedPunch[]) => {
    setModalPunches(punches);
    setStatusModalOpen(true);
  };

  const closeStatusModal = () => {
    setStatusModalOpen(false);
    setModalPunches([]);
  };

  const handleStatusModalSubmit = async (
    decisions: Record<string, "approve" | "reject">,
    notes: string
  ) => {
    if (modalPunches.length === 0) return;
    setApproving(true);
    setError(null);
    try {
      for (const punch of modalPunches) {
        const action = decisions[punch.id] ?? "approve";
        await dtrService.reviewPunch(punch.id, action, notes);
      }
      await loadData(weekStart);
      closeStatusModal();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update punches");
    } finally {
      setApproving(false);
    }
  };

  const handleExport = () => downloadWeekCsv({ weekStart, weekEnd, rows });

  /** Admin override: close an employee's open (forgotten) shift manually */
  const [overrideTarget, setOverrideTarget] = useState<{
    employeeId: string;
    employeeName: string;
    timeInIso: string;
  } | null>(null);

  const handleOverrideSubmit = async (timeOutIso: string, notes: string) => {
    if (!overrideTarget) return;
    setApproving(true);
    setError(null);
    try {
      await dtrService.closeShift(overrideTarget.employeeId, timeOutIso, notes || undefined);
      await loadData(weekStart);
      setOverrideTarget(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to close shift");
    } finally {
      setApproving(false);
    }
  };

  /** Admin punch-edit modal target — one dtr_punches row (TIME IN or TIME OUT) */
  const [editTarget, setEditTarget] = useState<PunchEditTarget | null>(null);

  const handleEditSubmit = async (punchId: string, punchedAtIso: string, notes: string) => {
    setApproving(true);
    setError(null);
    try {
      await dtrService.editPunch(punchId, { punched_at: punchedAtIso }, notes);
      await loadData(weekStart);
      setEditTarget(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to edit punch");
    } finally {
      setApproving(false);
    }
  };

  /** Open review modal with every flagged punch for the whole week */
  const handleApproveAll = () => {
    const all = rows.flatMap(collectFlaggedPunches);
    if (all.length === 0) {
      setError("No flagged punches to review this week.");
      return;
    }
    openStatusModal(all);
  };

  /** Open review modal with every flagged punch for one employee */
  const handleApproveEmployee = (employeeId: string) => {
    const row = rows.find((r) => r.employee.id === employeeId);
    if (!row) return;
    const punches = collectFlaggedPunches(row);
    if (punches.length === 0) return;
    openStatusModal(punches);
  };

  if (loading && rows.length === 0) {
    return (
      <PageShell>
        <div className="flex items-center justify-center py-12">
          <LoadingSpinner message="Loading timesheets..." />
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell>
      {error && <Card className="mb-5 bg-red-50 p-4 text-red-600">{error}</Card>}

      {/* Controls */}
      <Card className="mb-5 flex flex-wrap gap-3 p-4">
        <Input
          className="min-w-64 flex-1"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search employee..."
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
        <Button
          className="border border-zinc-200 bg-white text-zinc-700"
          onClick={handleExport}
        >
          <Icon name="fa-download" className="mr-2" />
          Export
        </Button>
        <Button onClick={handleApproveAll} disabled={approving}>
          <Icon name="fa-check-double" className="mr-2" />
          {approving ? "Approving..." : "Approve All"}
        </Button>
        <StatusReviewModal
          open={statusModalOpen}
          onClose={closeStatusModal}
          onSubmit={handleStatusModalSubmit}
          punches={modalPunches}
          submitting={approving}
        />
      </Card>

      {/* Stats */}
      <div className="mb-5 grid gap-3 md:grid-cols-5">
        {[
          ["Total Hours", totals.hours.toFixed(1)],
          ["Overtime", totals.ot.toFixed(1)],
          ["Night Diff", totals.nd.toFixed(1)],
          ["Employees", rows.length.toString()],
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

      {/* Employee cards */}
      {refreshing && rows.length > 0 && (
        <Card className="mb-5 flex items-center justify-center p-4">
          <LoadingSpinner message="Refreshing timesheets..." />
        </Card>
      )}
      <div className="space-y-4">
        {filtered.map((r) => (
          <EmployeeCard
            key={r.employee.id}
            row={r}
            open={openId === r.employee.id}
            onToggle={() => setOpenId(openId === r.employee.id ? null : r.employee.id)}
            onPhotos={() => setPhotoOpenId(r.employee.id)}
            onTrips={() => setTripsOpenId(r.employee.id)}
            onApprove={() => handleApproveEmployee(r.employee.id)}
            onCloseShift={(timeInIso) =>
              setOverrideTarget({
                employeeId: r.employee.id,
                employeeName: r.employee.full_name,
                timeInIso,
              })
            }
            onEditPunch={setEditTarget}
          />
        ))}

        {filtered.length === 0 && (
          <Card className="p-8 text-center">
            <Icon name="fa-clock" className="mx-auto mb-2 text-zinc-400" />
            <p className="text-zinc-500">No timesheets found for this period.</p>
          </Card>
        )}
      </div>

      {/* Photo compilation modal */}
      {photoOpenId && (
        <PhotoModal
          row={rows.find((r) => r.employee.id === photoOpenId)!}
          open={true}
          onClose={() => setPhotoOpenId(null)}
        />
      )}

      {/* Trips modal */}
      {tripsOpenId && (
        <TripModal
          row={rows.find((r) => r.employee.id === tripsOpenId)!}
          onClose={() => setTripsOpenId(null)}
        />
      )}

      {/* Admin override: close a forgotten open shift */}
      <OverrideModal
        target={overrideTarget}
        submitting={approving}
        onClose={() => setOverrideTarget(null)}
        onSubmit={handleOverrideSubmit}
      />

      {/* Admin punch edit: fix one punch's clock time (audited) */}
      <EditPunchModal
        target={editTarget}
        submitting={approving}
        onClose={() => setEditTarget(null)}
        onSubmit={handleEditSubmit}
      />
    </PageShell>
  );
}

function EmployeeCard({
  row,
  open,
  onToggle,
  onPhotos,
  onTrips,
  onApprove,
  onCloseShift,
  onEditPunch,
}: {
  row: EmployeeWeek;
  open: boolean;
  onToggle: () => void;
  onPhotos: () => void;
  onTrips: () => void;
  onApprove: () => void;
  /** Opens the admin-override modal for the given open shift (its TIME IN ISO) */
  onCloseShift: (timeInIso: string) => void;
  /** Opens the punch-edit modal for one punch row (in or out) */
  onEditPunch: (edit: PunchEditTarget) => void;
}) {
  const hasTrips = row.trips.length > 0;
  const hasPhotos = row.photos.length > 0;
  const hasFlaggedPhotos = row.photos.some((p) => p.flagged);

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
            {row.employee.department || row.employee.role?.name || "—"}
          </div>
        </div>
        <div className="flex items-center gap-4">
          {/* Trips button — minimal, only shown for drivers with trips */}
          {hasTrips && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation(); // don't toggle the card
                onTrips();
              }}
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-semibold bg-blue-50 text-blue-700 hover:bg-blue-100 transition"
              title="View trips"
            >
              <Icon name="fa-route" className="text-[10px]" />
              {row.trips.length}
            </button>
          )}
          {/* Photo compilation button — always visible, minimal, amber-tinted if any flagged */}
          {hasPhotos && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation(); // don't toggle the card
                onPhotos();
              }}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-semibold transition ${
                hasFlaggedPhotos
                  ? 'bg-amber-50 text-amber-700 hover:bg-amber-100'
                  : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200'
              }`}
              title="View selfie compilation"
            >
              <Icon name="fa-camera" className="text-[10px]" />
              {row.photos.length}
            </button>
          )}
          <div className="text-right">
            <div className="mono font-semibold">{row.totalHours.toFixed(1)} hrs</div>
            <div className="text-xs text-zinc-400">
              incl. {row.overtimeHours.toFixed(1)} OT, {row.nightHours.toFixed(1)} ND
            </div>
          </div>
          <Badge
            tone={
              row.status === "Complete"
                ? "emerald"
                : row.status === "Flagged"
                  ? "rose"
                  : row.status === "Pending"
                    ? "amber"
                    : "zinc"
            }
          >
            {row.status}
          </Badge>
          <Icon name={open ? "fa-chevron-up" : "fa-chevron-down"} />
        </div>
      </div>
      {open && (
        <PunchTable
          row={row}
          onApprove={onApprove}
          onCloseShift={onCloseShift}
          onEditPunch={onEditPunch}
        />
      )}
    </Card>
  );
}

function PunchTable({
  row,
  onApprove,
  onCloseShift,
  onEditPunch,
}: {
  row: EmployeeWeek;
  onApprove: () => void;
  /** Opens the admin-override modal; receives the open stint's TIME IN ISO */
  onCloseShift: (timeInIso: string) => void;
  /** Opens the punch-edit modal for one punch row (in or out) */
  onEditPunch: (edit: PunchEditTarget) => void;
}) {
  return (
    <div className="border-t border-zinc-100 p-5">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[860px] text-center text-sm">
          <thead className="bg-zinc-50 text-[10px] uppercase tracking-wider text-zinc-400">
            <tr>
              <th className="p-3 text-left">Day</th>
              {row.days.map((d) => (
                <th key={d.date}>
                  {dayName(d.date)} <span className="font-normal normal-case">[{fmtMD(d.date)}]</span>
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
                            `Shift ${i + 1} — in ${formatClock(s.timeIn)}` +
                            (s.timeOut
                              ? `, out ${formatClock(s.timeOut)}`
                              : ", not yet timed out") +
                            (s.adminClosed ? " (TIME OUT inserted by admin)" : "")
                          }
                        >
                          {d.stints.length > 1 && (
                            <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-[9px] font-bold text-zinc-500">
                              {i + 1}
                            </span>
                          )}
                          <span className="flex items-center gap-0.5 rounded-lg bg-zinc-50 px-1.5 py-0.5 font-mono whitespace-nowrap text-zinc-700 ring-1 ring-zinc-200/70">
                            <button
                              type="button"
                              disabled={!s.timeInId}
                              onClick={() =>
                                s.timeInId &&
                                onEditPunch({
                                  punchId: s.timeInId,
                                  employeeName: row.employee.full_name,
                                  date: d.date,
                                  label: "TIME IN",
                                  currentIso: s.timeIn!,
                                })
                              }
                              className="rounded transition hover:bg-zinc-200"
                              title="Edit TIME IN (audited)"
                            >
                              {formatClock(s.timeIn)}
                              <Icon name="fa-pen" className="ml-1 text-[8px] text-zinc-400" />
                            </button>
                            {s.timeOut && (
                              <>
                                <span className="text-zinc-400">–</span>
                                <button
                                  type="button"
                                  disabled={!s.timeOutId}
                                  onClick={() =>
                                    s.timeOutId &&
                                    onEditPunch({
                                      punchId: s.timeOutId,
                                      employeeName: row.employee.full_name,
                                      date: d.date,
                                      label: "TIME OUT",
                                      currentIso: s.timeOut!,
                                    })
                                  }
                                  className="rounded transition hover:bg-zinc-200"
                                  title="Edit TIME OUT (audited)"
                                >
                                  {formatClock(s.timeOut)}
                                  <Icon name="fa-pen" className="ml-1 text-[8px] text-zinc-400" />
                                </button>
                              </>
                            )}
                          </span>
                          {s.inProgress && s.timeIn && (
                            <button
                              type="button"
                              onClick={() => onCloseShift(s.timeIn!)}
                              className="rounded-md bg-blue-600 px-1.5 py-0.5 text-[10px] font-semibold text-white hover:bg-blue-700 transition"
                              title="Admin override — close this forgotten open shift"
                            >
                              Close shift
                            </button>
                          )}
                          {s.adminClosed && (
                            <span
                              className="rounded-md bg-violet-100 px-1.5 py-0.5 text-[10px] font-bold text-violet-700"
                              title="This TIME OUT was inserted by an admin override"
                            >
                              ADMIN
                            </span>
                          )}
                        </div>
                      ))}
                      {d.flagged && (
                        <div className="text-[10px] font-semibold text-amber-600">
                          ⚑ off-site
                        </div>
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
                                <span
                                  className="ml-1 text-[10px] text-blue-600"
                                  title="On break"
                                >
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
              <td className="border-l border-zinc-200"></td><td></td><td></td><td className="border-l border-zinc-200"></td>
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
              <td className="border-l border-zinc-200"></td><td></td><td></td><td className="border-l border-zinc-200"></td>
            </tr>
            <tr className="border-t border-zinc-100 text-xs text-zinc-500">
              <td className="p-3 text-left font-semibold">Late</td>
              {row.days.map((d) => (
                <td key={d.date}>
                  {d.timeIn ? (
                    d.late ? (
                      <span className="text-amber-600" title="Clocked in late">●</span>
                    ) : (
                      <span className="text-emerald-600" title="On time">●</span>
                    )
                  ) : (
                    <span className="text-zinc-300">—</span>
                  )}
                </td>
              ))}
              <td className="border-l border-zinc-200"></td><td></td><td></td><td className="border-l border-zinc-200"></td>
            </tr>
            <tr className="border-t border-zinc-100">
              <td className="p-3 text-left text-xs font-semibold text-zinc-500">Approve</td>
              <td colSpan={row.days.length + 4} className="p-3 text-right">
                {row.flaggedPunchIds.length > 0 ? (
                  <button
                    type="button"
                    onClick={onApprove}
                    className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 transition"
                    title={`Approve ${row.flaggedPunchIds.length} flagged punch${row.flaggedPunchIds.length > 1 ? "es" : ""}`}
                  >
                    <Icon name="fa-check" className="mr-1.5 text-[10px]" />
                    Approve {row.flaggedPunchIds.length > 1 ? `all (${row.flaggedPunchIds.length})` : ""}
                  </button>
                ) : (
                  <span className="text-xs text-zinc-300">Nothing to approve</span>
                )}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}

// Persistent color-coded chip per punch type, so break selfies are
// identifiable without hovering
const LABEL_CHIP: Record<string, string> = {
  "TIME IN": "bg-emerald-600/90",
  "AM IN": "bg-emerald-600/90",
  "PM IN": "bg-emerald-600/90",
  "OT IN": "bg-teal-600/90",
  "BREAK OUT": "bg-amber-500/90",
  "BREAK IN": "bg-sky-600/90",
  "TIME OUT": "bg-zinc-800/90",
  "AM OUT": "bg-zinc-800/90",
  "PM OUT": "bg-zinc-800/90",
  "OT OUT": "bg-zinc-700/90",
};

// Photo compilation modal
function PhotoModal({
  row,
  open,
  onClose,
}: {
  row: EmployeeWeek;
  open: boolean;
  onClose: () => void;
}) {
  const [preview, setPreview] = useState<number | null>(null);

  if (!open || row.photos.length === 0) return null;

  // Group photos by date
  const photosByDate = new Map<string, PunchPhoto[]>();
  for (const p of row.photos) {
    if (!photosByDate.has(p.date)) photosByDate.set(p.date, []);
    photosByDate.get(p.date)!.push(p);
  }
  const sortedDates = [...photosByDate.keys()].sort();

  // Flat ordered list of photos for lightbox navigation
  const flat: Array<{ photo: PunchPhoto; date: string }> = [];
  for (const date of sortedDates) {
    for (const photo of photosByDate.get(date)!) flat.push({ photo, date });
  }

  const current = preview !== null ? flat[preview] : null;
  const step = (dir: 1 | -1) => {
    if (preview === null) return;
    const next = (preview + dir + flat.length) % flat.length;
    setPreview(next);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Selfie compilation"
    >
      <div
        className="w-full max-w-4xl max-h-[85vh] overflow-auto rounded-2xl bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between p-4 border-b border-zinc-100 bg-white rounded-t-2xl">
          <h3 className="font-bold text-zinc-900">
            Selfies — {row.employee.full_name} ({row.employee.employee_id})
          </h3>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-zinc-400 hover:bg-zinc-100 hover:text-zinc-600"
            aria-label="Close"
          >
            <Icon name="fa-times" className="text-xl" />
          </button>
        </div>
        <div className="p-4">
          {sortedDates.map((date) => (
            <div key={date} className="mb-6">
              <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-zinc-700">
                <span>{dayName(date)} {date}</span>
                <span className="text-[10px] uppercase tracking-widest text-zinc-400">
                  {photosByDate.get(date)!.length} photo{photosByDate.get(date)!.length > 1 ? 's' : ''}
                </span>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                {photosByDate.get(date)!.map((p) => {
                  const idx = flat.findIndex((f) => f.photo.id === p.id);
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setPreview(idx)}
                      className="relative group cursor-zoom-in text-left"
                      title="Click to preview"
                    >
                      <img
                        src={p.url}
                        alt={`${p.label} at ${p.time}`}
                        className="w-full aspect-square object-cover rounded-xl border border-zinc-200 shadow-sm transition-shadow hover:shadow-md"
                        loading="lazy"
                      />
                      <div className="absolute inset-0 rounded-xl bg-gradient-to-t from-black/60 via-black/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                      <span
                        className={`absolute left-2 top-2 rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white shadow ${
                          LABEL_CHIP[p.label] ?? "bg-zinc-600/90"
                        }`}
                      >
                        {p.label}
                      </span>
                      <div className="absolute bottom-2 left-2 right-2 text-white text-[10px] font-medium opacity-0 group-hover:opacity-100 transition-opacity">
                        <div className="flex items-center gap-1">
                          <Icon name="fa-clock" className="text-[9px]" />
                          {p.time}
                        </div>
                        {p.flagged && (
                          <span className="ml-1 mt-0.5 inline-block rounded-full bg-rose-50 px-2 py-0.5 text-[8px] font-bold uppercase tracking-wider text-rose-700">
                            off-site
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Full-size preview lightbox */}
      {current && (
        <div
          className="fixed inset-0 z-[60] flex flex-col items-center justify-center bg-black/90 p-4"
          onClick={() => setPreview(null)}
        >
          <img
            src={current.photo.url}
            alt={`${current.photo.label} at ${current.photo.time}`}
            className="max-h-[75vh] max-w-full rounded-lg object-contain shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
          <div
            className="mt-4 flex items-center gap-4 text-white"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => step(-1)}
              disabled={flat.length <= 1}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-30 transition"
              aria-label="Previous photo"
            >
              <Icon name="fa-chevron-left" />
            </button>
            <div className="text-center text-xs">
              <div className="font-semibold">
                {current.photo.label} · {dayName(current.date)}{" "}
                {fmtShort(current.date)} · {current.photo.time}
              </div>
              <div className="text-white/50">
                {preview! + 1} of {flat.length}
                {current.photo.flagged && (
                  <span className="ml-2 rounded-full bg-rose-500/20 px-2 py-0.5 text-[8px] font-bold uppercase tracking-wider text-rose-300">
                    off-site
                  </span>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => step(1)}
              disabled={flat.length <= 1}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-30 transition"
              aria-label="Next photo"
            >
              <Icon name="fa-chevron-right" />
            </button>
          </div>
          <button
            type="button"
            onClick={() => setPreview(null)}
            className="mt-3 text-[10px] uppercase tracking-widest text-white/50 hover:text-white transition"
          >
            Back to grid
          </button>
        </div>
      )}
    </div>
  );
}

function TripModal({
  row,
  onClose,
}: {
  row: EmployeeWeek;
  onClose: () => void;
}) {
  const trips = row.trips; // already sorted by date, then depart time

  const statusChip = (status: TripInfo["status"]) => {
    const tone =
      status === "completed"
        ? "bg-emerald-50 text-emerald-700"
        : status === "in_progress"
          ? "bg-blue-50 text-blue-700"
          : status === "cancelled"
            ? "bg-zinc-100 text-zinc-500"
            : "bg-amber-50 text-amber-700"; // scheduled
    const label = status === "in_progress" ? "in progress" : status;
    return (
      <span
        className={`inline-block rounded-full px-2 py-0.5 text-[8px] font-bold uppercase tracking-wider ${tone}`}
      >
        {label}
      </span>
    );
  };

  // Group trips by day (Mon–Sun), preserving date order
  const dayGroups: Array<{ date: string; trips: TripInfo[] }> = [];
  for (const t of trips) {
    const last = dayGroups[dayGroups.length - 1];
    if (last && last.date === t.date) last.trips.push(t);
    else dayGroups.push({ date: t.date, trips: [t] });
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[85vh] overflow-auto rounded-2xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between p-4 border-b border-zinc-100 bg-white rounded-t-2xl">
          <h3 className="font-bold text-zinc-900">
            Trips — {row.employee.full_name} ({row.employee.employee_id})
          </h3>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-zinc-400 hover:bg-zinc-100 hover:text-zinc-600"
            aria-label="Close"
          >
            <Icon name="fa-times" className="text-xl" />
          </button>
        </div>
        <div className="p-4">
          {trips.length === 0 ? (
            <p className="py-8 text-center text-sm text-zinc-400">
              No trips recorded this week.
            </p>
          ) : (
            <div className="space-y-5">
              {dayGroups.map(({ date, trips: dayTrips }) => (
                <div key={date}>
                  {/* Day separator */}
                  <div className="mb-2 flex items-center gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                      {dayName(date)}{" "}
                      <span className="font-medium normal-case text-zinc-400">
                        [{fmtMD(date)}]
                      </span>
                    </span>
                    <span className="h-px flex-1 bg-zinc-100" />
                    <span className="text-[10px] text-zinc-400">
                      {dayTrips.length} trip{dayTrips.length > 1 ? "s" : ""}
                    </span>
                  </div>
                  <table className="w-full min-w-[540px] text-left text-sm">
                    <thead className="bg-zinc-50 text-[9px] uppercase tracking-wider text-zinc-400">
                      <tr>
                        <th className="p-2">Route</th>
                        <th className="p-2">Purpose</th>
                        <th className="p-2">Depart</th>
                        <th className="p-2">Arrive</th>
                        <th className="p-2">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {dayTrips.map((t, i) => (
                        <tr
                          key={`${t.date}-${t.depart ?? ""}-${i}`}
                          className="border-t border-zinc-100 align-top"
                        >
                          <td className="p-2 font-semibold text-zinc-800">
                            <span className="flex items-start gap-1.5">
                              <Icon
                                name="fa-route"
                                className="mt-1 text-[10px] text-zinc-300"
                              />
                              <span>
                                {t.origin === t.destination ? (
                                  t.destination
                                ) : (
                                  <>
                                    {t.origin}{" "}
                                    <span className="text-zinc-400">→</span>{" "}
                                    {t.destination}
                                  </>
                                )}
                              </span>
                            </span>
                          </td>
                          <td className="max-w-[220px] p-2 text-xs text-zinc-500">
                            <span className="line-clamp-2">{t.purpose || "—"}</span>
                          </td>
                          <td className="p-2 text-xs text-zinc-500">{t.depart ?? "—"}</td>
                          <td className="p-2 text-xs text-zinc-500">
                            {t.arrive ?? (t.status === "in_progress" ? "en route" : "—")}
                          </td>
                          <td className="p-2">{statusChip(t.status)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function StatusReviewModal({
  open,
  onClose,
  onSubmit,
  punches,
  submitting,
}: {
  open: boolean;
  onClose: () => void;
  onSubmit: (decisions: Record<string, "approve" | "reject">, notes: string) => void;
  punches: FlaggedPunch[];
  submitting: boolean;
}) {
  const [decisions, setDecisions] = useState<Record<string, "approve" | "reject">>({});
  const [notes, setNotes] = useState("");
  const [zoom, setZoom] = useState<string | null>(null);

  // Reset local state each time the modal opens
  useEffect(() => {
    if (open) {
      setDecisions({});
      setNotes("");
      setZoom(null);
    }
  }, [open]);

  if (!open) return null;

  const decisionOf = (id: string): "approve" | "reject" => decisions[id] ?? "approve";
  const setDecision = (id: string, d: "approve" | "reject") =>
    setDecisions((prev) => ({ ...prev, [id]: d }));

  const approveCount = punches.filter((p) => decisionOf(p.id) === "approve").length;
  const rejectCount = punches.length - approveCount;
  const allApprove = approveCount === punches.length;
  const allReject = rejectCount === punches.length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={submitting ? undefined : onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Review flagged punches"
    >
      <div
        className="flex max-h-[85vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-zinc-100 p-4">
          <div>
            <h3 className="font-bold text-zinc-900">Review Flagged DTRs</h3>
            <p className="mt-0.5 text-xs text-zinc-500">
              {punches.length === 1
                ? "1 flagged punch needs review."
                : `${punches.length} flagged punches need review.`}{" "}
              Check each selfie, then approve (count it) or reject (exclude it).
            </p>
          </div>
          <button
            onClick={onClose}
            disabled={submitting}
            className="p-1 rounded-lg text-zinc-400 hover:bg-zinc-100 hover:text-zinc-600 disabled:opacity-40"
            aria-label="Close"
          >
            <Icon name="fa-times" className="text-xl" />
          </button>
        </div>

        {/* Punch list */}
        <div className="flex-1 divide-y divide-zinc-100 overflow-y-auto p-2">
          {punches.map((p) => {
            const d = decisionOf(p.id);
            return (
              <div key={p.id} className="flex items-center gap-3 rounded-xl p-2">
                {/* Selfie thumbnail (click to enlarge) */}
                <button
                  type="button"
                  onClick={() => {
                    if (p.photoUrl) setZoom(p.photoUrl);
                  }}
                  disabled={!p.photoUrl || submitting}
                  className="shrink-0 disabled:cursor-default"
                  aria-label="View selfie"
                >
                  {p.photoUrl ? (
                    <img
                      src={p.photoUrl}
                      alt={`${p.label} selfie`}
                      className="h-12 w-12 rounded-lg border border-zinc-200 object-cover"
                    />
                  ) : (
                    <span className="flex h-12 w-12 items-center justify-center rounded-lg border border-zinc-200 bg-zinc-50 text-zinc-400">
                      <Icon name="fa-user" />
                    </span>
                  )}
                </button>

                {/* Details */}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-white ${
                        LABEL_CHIP[p.label] ?? "bg-zinc-600/90"
                      }`}
                    >
                      {p.label}
                    </span>
                    <span className="text-sm font-semibold text-zinc-800">{p.time || "—"}</span>
                    {p.adminInserted && (
                      <span className="rounded bg-violet-100 px-1.5 py-0.5 text-[10px] font-bold text-violet-700">
                        ADMIN
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 truncate text-xs text-zinc-500">
                    {p.employeeName} · {fmtShort(p.date)} ·{" "}
                    {p.adminInserted ? "admin-inserted, no selfie/GPS" : "off-site"}
                  </p>
                </div>

                {/* Per-punch decision */}
                <div className="flex shrink-0 overflow-hidden rounded-lg border border-zinc-200">
                  <button
                    type="button"
                    title="Approve — count this punch"
                    aria-label="Approve punch"
                    disabled={submitting}
                    onClick={() => setDecision(p.id, "approve")}
                    className={`px-2.5 py-1.5 text-xs transition ${
                      d === "approve"
                        ? "bg-emerald-600 text-white"
                        : "bg-white text-zinc-400 hover:bg-zinc-50 hover:text-emerald-600"
                    }`}
                  >
                    <Icon name="fa-check" />
                  </button>
                  <button
                    type="button"
                    title="Reject — exclude this punch"
                    aria-label="Reject punch"
                    disabled={submitting}
                    onClick={() => setDecision(p.id, "reject")}
                    className={`border-l border-zinc-200 px-2.5 py-1.5 text-xs transition ${
                      d === "reject"
                        ? "bg-rose-600 text-white"
                        : "bg-white text-zinc-400 hover:bg-zinc-50 hover:text-rose-600"
                    }`}
                  >
                    <Icon name="fa-ban" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="border-t border-zinc-100 p-4">
          <p className="rounded-lg bg-zinc-50 p-2.5 text-xs text-zinc-500">
            {allApprove
              ? "All punches will be approved — counted in hours and no longer marked off-site."
              : allReject
                ? "All punches will be rejected — excluded from hours and marked as rejected."
                : `${approveCount} will be approved · ${rejectCount} will be rejected.`}
          </p>

          <label className="mt-3 block text-xs font-bold uppercase tracking-widest text-zinc-400">
            Notes (optional)
          </label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={2}
            disabled={submitting}
            placeholder="e.g. Verified with supervisor — employee was on an off-site delivery."
            className="mt-1.5 w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
          />

          <div className="mt-4 flex gap-3">
            <Button
              className="flex-1 border border-zinc-200 bg-white text-zinc-700"
              onClick={onClose}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button
              className={`flex-1 text-white ${
                allApprove
                  ? "bg-emerald-600 hover:bg-emerald-700"
                  : allReject
                    ? "bg-rose-600 hover:bg-rose-700"
                    : "bg-zinc-900 hover:bg-zinc-800"
              }`}
              onClick={() => onSubmit(decisions, notes)}
              disabled={submitting}
            >
              {submitting ? (
                "Saving..."
              ) : (
                <>
                  <Icon name="fa-check-double" className="mr-1.5 text-xs" />
                  {allApprove
                    ? `Approve all (${punches.length})`
                    : allReject
                      ? `Reject all (${punches.length})`
                      : `Apply ${punches.length} decisions`}
                </>
              )}
            </Button>
          </div>
        </div>
      </div>

      {/* Selfie lightbox */}
      {zoom && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/85 p-6"
          onClick={(e) => {
            e.stopPropagation();
            setZoom(null);
          }}
        >
          <img
            src={zoom}
            alt="Punch selfie"
            className="max-h-full max-w-full rounded-xl shadow-2xl"
          />
        </div>
      )}
    </div>
  );
}

/** Admin override: manually close an employee's forgotten open shift. */
function OverrideModal({
  target,
  submitting,
  onClose,
  onSubmit,
}: {
  target: { employeeId: string; employeeName: string; timeInIso: string } | null;
  submitting: boolean;
  onClose: () => void;
  onSubmit: (timeOutIso: string, notes: string) => void;
}) {
  const [time, setTime] = useState("");
  const [notes, setNotes] = useState("");

  // Reset local state each time the modal opens for a new target
  useEffect(() => {
    if (target) {
      setTime("");
      setNotes("");
    }
  }, [target]);

  if (!target) return null;

  const timeIn = new Date(target.timeInIso);
  // Open TIME IN as local HH:MM, for comparing against the chosen clock time
  const timeInClock = `${String(timeIn.getHours()).padStart(2, "0")}:${String(
    timeIn.getMinutes()
  ).padStart(2, "0")}`;

  // Overnight rule: a clock time BEFORE the TIME IN means the NEXT morning
  // (e.g. 9 PM time-in + 6 AM pick = 6 AM the following day). Later or equal
  // means the same calendar day.
  const resolveOutDate = (hhmm: string): Date => {
    const h = Number(hhmm.slice(0, 2));
    const m = Number(hhmm.slice(3, 5));
    const nextMorning = hhmm < timeInClock;
    return new Date(
      timeIn.getFullYear(),
      timeIn.getMonth(),
      timeIn.getDate() + (nextMorning ? 1 : 0),
      h,
      m,
      0,
      0
    );
  };

  // An option is unusable when it equals the TIME IN or its resolved datetime
  // is still in the future (can't close a shift that hasn't ended yet).
  const isDisabledOpt = (hhmm: string) => {
    if (hhmm === timeInClock) return true;
    return resolveOutDate(hhmm).getTime() > Date.now();
  };

  const handleSubmit = () => {
    if (!time) return;
    onSubmit(resolveOutDate(time).toISOString(), notes);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={submitting ? undefined : onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Close shift by admin override"
    >
      <div
        className="flex w-full max-w-md flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-zinc-100 p-4">
          <div>
            <h3 className="font-bold text-zinc-900">Close Shift — Admin Override</h3>
            <p className="mt-0.5 text-xs text-zinc-500">
              {target.employeeName} has no TIME OUT since{" "}
              <span className="font-mono font-semibold text-zinc-700">
                {formatClock(target.timeInIso)}
              </span>
              .
            </p>
          </div>
          <button
            onClick={onClose}
            disabled={submitting}
            className="p-1 rounded-lg text-zinc-400 hover:bg-zinc-100 hover:text-zinc-600 disabled:opacity-40"
            aria-label="Close"
          >
            <Icon name="fa-times" className="text-xl" />
          </button>
        </div>

        {/* Body */}
        <div className="space-y-4 p-4">
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-widest text-zinc-500">
              Departure time
            </label>
            <div className="mt-1.5">
              <TimePicker
                value={time}
                onChange={setTime}
                isDisabled={isDisabledOpt}
                hideDisabled
                step={30}
                disabled={submitting}
              />
            </div>
            <p className="mt-1.5 text-xs text-zinc-400">
              Times before the {formatClock(target.timeInIso)} TIME IN are treated as the next
              morning (overnight shifts). Times that haven't happened yet aren't offered.
            </p>
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase tracking-widest text-zinc-500">
              Notes (optional)
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              disabled={submitting}
              placeholder="e.g. Forgot to time out — verified with supervisor."
              className="mt-1.5 w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>

          <p className="rounded-lg bg-violet-50 p-2.5 text-xs text-violet-700">
            <Icon name="fa-shield-halved" className="mr-1.5 text-[10px]" />
            This inserts a TIME OUT on the employee's behalf, marked{" "}
            <strong>ADMIN</strong> on the timesheet and CSV. No selfie or GPS is recorded, so
            it lands in the flagged queue for normal review — it is not auto-approved.
          </p>
        </div>

        {/* Footer */}
        <div className="flex gap-3 border-t border-zinc-100 p-4">
          <Button
            className="flex-1 border border-zinc-200 bg-white text-zinc-700"
            onClick={onClose}
            disabled={submitting}
          >
            Cancel
          </Button>
          <Button
            className="flex-1 bg-blue-600 text-white hover:bg-blue-700"
            onClick={handleSubmit}
            disabled={submitting || !time}
          >
            {submitting ? (
              "Saving..."
            ) : (
              <>
                <Icon name="fa-user-shield" className="mr-1.5 text-xs" />
                Close shift
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}

/**
 * Admin punch-edit modal: changes the clock time of one existing punch row
 * (TIME IN or TIME OUT). The punch's DATE is fixed to its work_date — only the
 * time is editable here. Every submission requires a reason and is written to
 * the dtr_edit_log audit table by the backend (who, when, old → new, reason).
 */
function EditPunchModal({
  target,
  submitting,
  onClose,
  onSubmit,
}: {
  target: PunchEditTarget | null;
  submitting: boolean;
  onClose: () => void;
  onSubmit: (punchId: string, punchedAtIso: string, notes: string) => void;
}) {
  const [time, setTime] = useState("");
  const [notes, setNotes] = useState("");

  // Pre-fill the picker with the punch's current time each time it opens
  useEffect(() => {
    if (target) {
      const d = new Date(target.currentIso);
      setTime(
        `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`
      );
      setNotes("");
    }
  }, [target]);

  if (!target) return null;

  const workDate = new Date(target.date + "T00:00:00");

  // Resolve the chosen HH:MM onto the punch's fixed work date (local time).
  // No overnight inference here — the punch stays on its own date; admins
  // who need to move a punch across midnight edit the two punches in turn.
  const resolveIso = (hhmm: string): Date => {
    const h = Number(hhmm.slice(0, 2));
    const m = Number(hhmm.slice(3, 5));
    return new Date(
      workDate.getFullYear(),
      workDate.getMonth(),
      workDate.getDate(),
      h,
      m,
      0,
      0
    );
  };

  // Future times are rejected by the backend; disable them here too.
  const isDisabledOpt = (hhmm: string) => resolveIso(hhmm).getTime() > Date.now();

  const handleSubmit = () => {
    if (!time || !notes.trim()) return;
    onSubmit(target.punchId, resolveIso(time).toISOString(), notes.trim());
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={submitting ? undefined : onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Edit punch time"
    >
      <div
        className="flex w-full max-w-md flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-zinc-100 p-4">
          <div>
            <h3 className="font-bold text-zinc-900">
              Edit {target.label === "TIME IN" ? "Time In" : "Time Out"}
            </h3>
            <p className="mt-0.5 text-xs text-zinc-500">
              {target.employeeName} · {target.date} · currently{" "}
              <span className="font-mono font-semibold text-zinc-700">
                {formatClock(target.currentIso)}
              </span>
            </p>
          </div>
          <button
            onClick={onClose}
            disabled={submitting}
            className="p-1 rounded-lg text-zinc-400 hover:bg-zinc-100 hover:text-zinc-600 disabled:opacity-40"
            aria-label="Close"
          >
            <Icon name="fa-times" className="text-xl" />
          </button>
        </div>

        {/* Body */}
        <div className="space-y-4 p-4">
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-widest text-zinc-500">
              New time
            </label>
            <div className="mt-1.5">
              <TimePicker
                value={time}
                onChange={setTime}
                isDisabled={isDisabledOpt}
                hideDisabled
                step={30}
                disabled={submitting}
              />
            </div>
            <p className="mt-1.5 text-xs text-zinc-400">
              The date stays {target.date} — only the clock time changes. Future times aren't
              offered. Type-in also works: 645, 1830 or 645p.
            </p>
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase tracking-widest text-zinc-500">
              Reason <span className="text-rose-500">*</span>
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              disabled={submitting}
              placeholder="Required — e.g. Wrong punch time; verified against gate log."
              className="mt-1.5 w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>

          <p className="rounded-lg bg-amber-50 p-2.5 text-xs text-amber-700">
            <Icon name="fa-clipboard-list" className="mr-1.5 text-[10px]" />
            This change is <strong>logged</strong> — who edited it, when, the old and new
            times, and your reason. The punch shows an edited marker on the timesheet.
          </p>
        </div>

        {/* Footer */}
        <div className="flex gap-3 border-t border-zinc-100 p-4">
          <Button
            className="flex-1 border border-zinc-200 bg-white text-zinc-700"
            onClick={onClose}
            disabled={submitting}
          >
            Cancel
          </Button>
          <Button
            className="flex-1 bg-blue-600 text-white hover:bg-blue-700"
            onClick={handleSubmit}
            disabled={submitting || !time || !notes.trim()}
          >
            {submitting ? (
              "Saving..."
            ) : (
              <>
                <Icon name="fa-pen" className="mr-1.5 text-xs" />
                Save edit
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
