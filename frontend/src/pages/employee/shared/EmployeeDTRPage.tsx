import { useEffect, useState, useCallback } from "react";
import { useAuth } from "../../../hooks/useAuth";
import dtrService, { type DTRPunch } from "../../../services/dtr.service";
import SelfiePunchSheet, { type Site, type Punch } from "../../../components/common/SelfiePunchSheet";
import { toast } from "react-toastify";
import { useHistory } from "react-router-dom";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

type EmployeeDTRPageProps = {
  /** Optional site override - if not provided, will fetch from backend based on role */
  sites?: Site[];
  /** Role-specific title */
  pageTitle?: string;
};

/* -------------------------------------------------------------------------- */
/* EmployeeDTRPage - Shared component for Office Staff & Warehouse Staff      */
/* -------------------------------------------------------------------------- */

export default function EmployeeDTRPage({ sites: overrideSites, pageTitle = "Daily Time Record" }: EmployeeDTRPageProps) {
  const { user, loading: authLoading } = useAuth();
  const history = useHistory();

  const [punches, setPunches] = useState<DTRPunch[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [sites, setSites] = useState<Site[]>(overrideSites || []);
  const [activeSheet, setActiveSheet] = useState<string | null>(null);
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date());

  // Punch labels for office staff (AM IN, AM OUT, PM IN, PM OUT, OT IN, OT OUT)
  const PUNCH_LABELS = [
    { label: "AM IN", order: 1 },
    { label: "AM OUT", order: 2 },
    { label: "PM IN", order: 3 },
    { label: "PM OUT", order: 4 },
    { label: "OT IN", order: 5 },
    { label: "OT OUT", order: 6 },
  ];

  // Load active shift punches (works across date boundaries)
  const loadActiveShift = useCallback(async () => {
    if (!user) return;
    try {
      setIsLoading(true);
      const data = await dtrService.getActiveShiftPunches();
      setPunches(data.punches || []);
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
        // Fallback to default office site
        setSites([
          { name: "RILCO Office", lat: 14.5834, lng: 121.0512 },
        ]);
      }
    }
    fetchSites();
  }, [overrideSites]);

  // Load active shift on mount and when user changes
  useEffect(() => {
    if (!authLoading && user) {
      loadActiveShift();
    }
  }, [authLoading, user, loadActiveShift]);

  // Check if a punch label has been completed
  const isPunchCompleted = (label: string): boolean => {
    return punches.some((p) => p.label === label);
  };

  // Get the next available punch label
  const getNextPunchLabel = (): string | null => {
    for (const { label } of PUNCH_LABELS) {
      if (!isPunchCompleted(label)) {
        return label;
      }
    }
    return null; // All punches completed for this shift
  };

  // Handle punch submission
  const handlePunchSubmit = async (punch: Punch) => {
    try {
      await dtrService.submitPunch({
        label: punch.label,
        lat: punch.lat,
        lng: punch.lng,
        accuracy: punch.accuracy,
        siteName: punch.siteName,
        distance: Math.round(punch.distance ?? 0),
        withinSite: punch.withinSite,
        photo: punch.photo,
        fullLocation: punch.fullLocation,
        // Include all required fields from Punch type
        time: punch.time,
        iso: punch.iso,
        employeeId: punch.employeeId,
        employeeName: punch.employeeName,
      });

      toast.success(`${punch.label} recorded successfully`);
      setActiveSheet(null);
      loadActiveShift(); // Reload to get updated punches
    } catch (error: any) {
      console.error("Punch failed:", error);
      toast.error(error.response?.data?.message || "Failed to record punch");
    }
  };

  // Handle opening punch sheet
  const handleOpenPunchSheet = (label: string) => {
    if (isPunchCompleted(label)) {
      toast.info(`${label} already recorded for this shift`);
      return;
    }
    setActiveSheet(label);
  };

  // Handle cancel from sheet
  const handleCancelSheet = () => {
    setActiveSheet(null);
  };

  // Get status text for display
  const getShiftStatus = () => {
    if (punches.length === 0) return { text: "Not timed in", color: "text-zinc-400" };
    const hasAMIn = isPunchCompleted("AM IN");
    const hasAMOut = isPunchCompleted("AM OUT");
    const hasPMIn = isPunchCompleted("PM IN");
    const hasPMOut = isPunchCompleted("PM OUT");
    const hasOTIn = isPunchCompleted("OT IN");
    const hasOTOut = isPunchCompleted("OT OUT");

    if (!hasAMIn) return { text: "Shift not started", color: "text-zinc-400" };
    if (!hasAMOut) return { text: "On AM shift", color: "text-emerald-400" };
    if (!hasPMIn) return { text: "On break", color: "text-amber-400" };
    if (!hasPMOut) return { text: "On PM shift", color: "text-emerald-400" };
    if (!hasOTIn) return { text: "PM shift complete", color: "text-emerald-400" };
    if (!hasOTOut) return { text: "On overtime", color: "text-blue-400" };
    return { text: "Shift complete", color: "text-emerald-400" };
  };

  const shiftStatus = getShiftStatus();

  // Render punch card
  const renderPunchCard = ({ label }: { label: string; order?: number }) => {
    const completed = isPunchCompleted(label);
    const punch = punches.find(p => p.label === label);
    const isNext = !completed && getNextPunchLabel() === label;

    return (
      <div
        key={label}
        className={`relative rounded-2xl p-5 transition-all ${
          completed
            ? "bg-emerald-50 border-2 border-emerald-200"
            : isNext
            ? "bg-white border-2 border-emerald-400 shadow-lg"
            : "bg-white border border-zinc-200"
        }`}
        onClick={() => !completed && handleOpenPunchSheet(label)}
        style={{ cursor: completed ? "default" : "pointer" }}
      >
        {/* Status indicator */}
        <div className="absolute top-3 right-3">
          {completed && (
            <span className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-700 text-xs font-semibold">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Done
            </span>
          )}
          {isNext && !completed && (
            <span className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500 text-white text-xs font-semibold animate-pulse">
              <span className="h-1.5 w-1.5 rounded-full bg-white/50 animate-pulse" />
              Next
            </span>
          )}
        </div>

        {/* Punch label */}
        <div className="mb-3">
          <span className={`inline-block px-3 py-1 rounded-lg text-xs font-bold uppercase tracking-wider ${
            completed ? "bg-emerald-100 text-emerald-700" : "bg-zinc-100 text-zinc-600"
          }`}>
            {label}
          </span>
        </div>

        {/* Time display */}
        <div className="font-mono text-2xl font-bold tabular-nums text-zinc-900">
          {completed && punch ? punch.time : "--:--:--"}
        </div>

        {/* Date */}
        <div className="text-xs text-zinc-500 mt-1">
          {completed && punch
            ? new Date(punch.iso).toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" })
            : "Not recorded"}
        </div>

        {/* Site info */}
        {completed && punch && punch.siteName && (
          <div className="mt-2 text-xs text-zinc-500 flex items-center gap-1">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            {punch.siteName}
          </div>
        )}

        {/* Click hint */}
        {!completed && isNext && (
          <div className="mt-3 text-xs text-emerald-600 font-medium">
            Tap to punch
          </div>
        )}
      </div>
    );
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-50">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-emerald-500 border-t-transparent" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-50">
        <p className="text-zinc-500">Please log in</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-50 pb-12">
      {/* Header */}
      <header className="bg-white border-b border-zinc-200 sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-zinc-900">{pageTitle}</h1>
              <p className="text-sm text-zinc-500 mt-1">
                {user.user_metadata?.full_name || user.email} • {user.user_metadata?.role_name || user.user_metadata?.role || 'Employee'}
              </p>
            </div>
            <div className="text-right">
              <div className={`font-mono text-lg font-semibold ${shiftStatus.color}`}>
                {shiftStatus.text}
              </div>
              <div className="text-xs text-zinc-400">
                {new Date().toLocaleDateString([], { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-4 py-6">
        {/* Punch Cards Grid */}
        <section className="mb-8">
          <h2 className="text-lg font-semibold text-zinc-900 mb-4 flex items-center gap-2">
            <svg className="w-5 h-5 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            Time Entries
          </h2>

          {isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
              {PUNCH_LABELS.map(({ label }, index) => (
                <div key={`skeleton-${label}-${index}`} className="rounded-2xl p-5 bg-white border border-zinc-200 animate-pulse">
                  <div className="h-5 w-20 bg-zinc-200 rounded mb-3" />
                  <div className="h-10 w-24 bg-zinc-200 rounded" />
                  <div className="h-4 w-32 bg-zinc-200 rounded mt-1" />
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
              {PUNCH_LABELS.map(renderPunchCard)}
            </div>
          )}

          {/* Empty state / all complete message */}
          {punches.length === 0 && !isLoading && (
            <div className="text-center py-12 bg-white rounded-2xl border border-zinc-200">
              <svg className="mx-auto h-12 w-12 text-zinc-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <p className="mt-4 text-zinc-500">No active shift. Tap "AM IN" to start your day.</p>
            </div>
          )}

          {getNextPunchLabel() === null && punches.length > 0 && !isLoading && (
            <div className="text-center py-8 bg-emerald-50 rounded-2xl border border-emerald-200 mt-4">
              <svg className="mx-auto h-10 w-10 text-emerald-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <p className="mt-3 text-emerald-700 font-medium">All time entries complete for this shift!</p>
              <p className="text-sm text-emerald-600">Next shift will start tomorrow.</p>
            </div>
          )}
        </section>

        {/* Shift Summary */}
        {punches.length > 0 && (
          <section className="bg-white rounded-2xl border border-zinc-200 p-5">
            <h3 className="text-lg font-semibold text-zinc-900 mb-4 flex items-center gap-2">
              <svg className="w-5 h-5 text-zinc-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
              </svg>
              Shift Summary
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {PUNCH_LABELS.map(({ label }) => {
                const punch = punches.find(p => p.label === label);
                if (!punch) return null;
                return (
                  <div key={label} className="flex items-center justify-between py-2 border-b border-zinc-100 last:border-0">
                    <span className="text-sm font-medium text-zinc-600 uppercase tracking-wider">{label}</span>
                    <div className="text-right">
                      <div className="font-mono font-semibold text-zinc-900">{punch.time}</div>
                      <div className="text-xs text-zinc-500">{punch.siteName || "Unknown site"}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Refresh button */}
        <div className="mt-6 text-center">
          <button
            onClick={loadActiveShift}
            disabled={isLoading}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-zinc-300 text-zinc-700 font-medium hover:bg-zinc-50 transition-colors disabled:opacity-50"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            Refresh
          </button>
          <p className="mt-2 text-xs text-zinc-400">Last updated: {lastRefresh.toLocaleTimeString()}</p>
        </div>
      </main>

      {/* Selfie Punch Sheet Modal */}
      {activeSheet && (
        <SelfiePunchSheet
          label={activeSheet}
          sites={sites.length > 0 ? sites : [{ name: "RILCO Office", lat: 14.5834, lng: 121.0512 }]}
          radiusM={200}
          enforceGeofence={true}
          employeeId={user.id}
          employeeName={user.user_metadata?.full_name || user.email}
          onCancel={handleCancelSheet}
          onConfirm={handlePunchSubmit}
        />
      )}
    </div>
  );
}