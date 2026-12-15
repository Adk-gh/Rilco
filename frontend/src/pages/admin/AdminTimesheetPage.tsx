import { useState, useEffect, useCallback, useMemo } from "react";
import PageShell from "../../components/common/PageShell";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import { Badge, Button, Card, Icon, Input, Select } from "../../components/common/ui";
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

/** Monday of the week containing `d`, as YYYY-MM-DD */
function mondayISO(d: Date): string {
  const dow = (d.getDay() + 6) % 7; // 0 = Monday
  const mon = new Date(d.getFullYear(), d.getMonth(), d.getDate() - dow);
  return `${mon.getFullYear()}-${String(mon.getMonth() + 1).padStart(2, "0")}-${String(mon.getDate()).padStart(2, "0")}`;
}

const fmtShort = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric" });

/** Numeric month/day of an ISO date, e.g. "12/14" */
const fmtMD = (iso: string) => {
  const d = new Date(`${iso}T00:00:00`);
  return `${d.getMonth() + 1}/${d.getDate()}`;
};

export default function AdminTimesheetPage() {
  const [weekStart, setWeekStart] = useState(() => mondayISO(new Date()));
  const [rows, setRows] = useState<EmployeeWeek[]>([]);
  const [openId, setOpenId] = useState<string | null>(null);
  const [photoOpenId, setPhotoOpenId] = useState<string | null>(null);
  const [tripsOpenId, setTripsOpenId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [approving, setApproving] = useState(false);

  const weekEnd = useMemo(() => addDays(weekStart, 6), [weekStart]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await adminTimesheetService.getWeekData(weekStart);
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
      setLoading(false);
    }
  }, [weekStart]);

  useEffect(() => {
    loadData();
  }, [loadData]);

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
      pending: rows.filter((r) => r.status === "Pending" || r.status === "Flagged").length,
      flagged: rows.filter((r) => r.flaggedCount > 0).length,
    }),
    [rows]
  );

  const handleApproveAll = async () => {
    const flaggedIds = rows.flatMap((r) => r.flaggedPunchIds);
    if (flaggedIds.length === 0) {
      setError("No flagged punches to approve this week.");
      return;
    }
    setApproving(true);
    setError(null);
    try {
      await adminTimesheetService.approvePunches(flaggedIds);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to approve punches");
    } finally {
      setApproving(false);
    }
  };

  const handleExport = () => downloadWeekCsv({ weekStart, weekEnd, rows });

  /** Approve every flagged punch for one employee */
  const handleApproveEmployee = async (employeeId: string) => {
    const row = rows.find((r) => r.employee.id === employeeId);
    if (!row || row.flaggedPunchIds.length === 0) return;
    setError(null);
    try {
      await adminTimesheetService.approvePunches(row.flaggedPunchIds);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to approve punches");
    }
  };

  const weekOptions = [-7, 0, 7].map((offset) => {
    const iso = addDays(weekStart, offset);
    const label =
      offset === 0 ? "This Week" : offset < 0 ? "Previous Week" : "Next Week";
    return (
      <option key={iso} value={iso}>
        {label} ({fmtShort(iso)} – {fmtShort(addDays(iso, 6))})
      </option>
    );
  });

  if (loading && rows.length === 0) {
    return (
      <PageShell
        title="Employee Timesheet"
        subtitle="Review, edit, and approve weekly DTR records"
      >
        <div className="flex items-center justify-center py-12">
          <LoadingSpinner message="Loading timesheets..." />
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell
      title="Employee Timesheet"
      subtitle="Review, edit, and approve weekly DTR records"
    >
      {error && <Card className="mb-5 bg-red-50 p-4 text-red-600">{error}</Card>}

      {/* Controls */}
      <Card className="mb-5 flex flex-wrap gap-3 p-4">
        <Input
          className="min-w-64 flex-1"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search employee..."
        />
        <Select value={weekStart} onChange={(e) => setWeekStart(e.target.value)}>
          {weekOptions}
        </Select>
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
      </Card>

      {/* Stats */}
      <div className="mb-5 grid gap-3 md:grid-cols-4">
        {[
          ["Total Hours", totals.hours.toFixed(1)],
          ["Overtime", totals.ot.toFixed(1)],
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
}: {
  row: EmployeeWeek;
  open: boolean;
  onToggle: () => void;
  onPhotos: () => void;
  onTrips: () => void;
  onApprove: () => void;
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
              incl. {row.overtimeHours.toFixed(1)} OT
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
      {open && <PunchTable row={row} onApprove={onApprove} />}
    </Card>
  );
}

function PunchTable({
  row,
  onApprove,
}: {
  row: EmployeeWeek;
  onApprove: () => void;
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
              <th>Regular</th>
              <th>OT</th>
              <th>Total</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-t border-zinc-100">
              <td className="p-3 text-left font-semibold">Time In / Out</td>
              {row.days.map((d) => (
                <td key={d.date} className="text-xs">
                  {d.timeIn ? (
                    <>
                      {formatClock(d.timeIn)}
                      {d.timeOut && <> – {formatClock(d.timeOut)}</>}
                      {d.flagged && (
                        <div className="text-[10px] font-semibold text-amber-600">
                          ⚑ off-site
                        </div>
                      )}
                    </>
                  ) : (
                    <span className="text-zinc-300">—</span>
                  )}
                </td>
              ))}
              <td className="mono">{row.regularHours.toFixed(1)}</td>
              <td className="mono">{row.overtimeHours.toFixed(1)}</td>
              <td className="mono font-bold">{row.totalHours.toFixed(1)}</td>
            </tr>
            <tr className="border-t border-zinc-100 text-xs text-zinc-500">
              <td className="p-3 text-left font-semibold">Break</td>
              {row.days.map((d) => (
                <td key={d.date} className="text-xs">
                  {d.breakOut || d.breakIn ? (
                    <>
                      {formatClock(d.breakOut)}
                      {d.breakIn && <> – {formatClock(d.breakIn)}</>}
                      {!d.breakIn && d.breakOut && (
                        <span
                          className="ml-1 text-[10px] text-blue-600"
                          title="On break"
                        >
                          ☕
                        </span>
                      )}
                    </>
                  ) : d.timeIn ? (
                    <span className="text-zinc-300">—</span>
                  ) : (
                    <span className="text-zinc-300"></span>
                  )}
                </td>
              ))}
              <td colSpan={3} />
            </tr>
            <tr className="border-t border-zinc-100 text-xs text-zinc-500">
              <td className="p-3 text-left font-semibold">Hours</td>
              {row.days.map((d) => (
                <td key={d.date} className="mono">
                  {d.timeIn
                    ? `${d.hours.toFixed(1)}${d.overtime ? ` +${d.overtime.toFixed(1)}` : ""}`
                    : "—"}
                  {d.inProgress && (
                    <span className="ml-1 text-[10px] text-blue-600" title="Shift in progress">
                      ⏳
                    </span>
                  )}
                </td>
              ))}
              <td colSpan={3} />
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
              <td colSpan={3} />
            </tr>
            <tr className="border-t border-zinc-100">
              <td className="p-3 text-left text-xs font-semibold text-zinc-500">Approve</td>
              <td colSpan={row.days.length + 3} className="p-3 text-right">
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
