import { useCallback, useEffect, useMemo, useState } from "react";
import DriverHeader from "./DriverHeader";
import { Badge, Card, Icon } from "../../../components/common/ui";
import { useAuth } from "../../../hooks/useAuth";
import tripService from "../../../services/trip.service";
import type { Trip } from "../../../types/trip.types";

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

const pad = (n: number): string => String(n).padStart(2, "0");

/** YYYY-MM-DD in the device's local timezone. */
const localDate = (d: Date): string =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** Date part of a PostgREST timestamp ("2026-12-15T…" or "2026-12-15 …"). */
const datePart = (v: string | null | undefined): string | null => {
  if (!v) return null;
  return v.split("T")[0].split(" ")[0] || null;
};

/**
 * Strip the timezone suffix PostgREST appends ("+00", "+00:00", "Z") so the
 * digits the driver wrote stay local — driver_trips times round-trip unchanged
 * through Supabase's UTC session, so re-applying an offset would shift them.
 */
const stripTz = (v: string | null | undefined): string | null => {
  if (!v) return null;
  return v.replace(/(Z|[+-]\d{2}(?::?\d{2})?)$/, "").trim();
};

/** A trip's moment built from its date + time columns (null when unparseable). */
const tripMoment = (
  date: string | null | undefined,
  time: string | null | undefined,
): Date | null => {
  const d = datePart(date);
  if (!d) return null;
  const t = (stripTz(time) ?? "00:00:00").split(".")[0];
  const parsed = new Date(`${d}T${t}`);
  return isNaN(parsed.getTime()) ? null : parsed;
};

/** "10:42 AM" */
const fmtClock = (d: Date): string =>
  d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

/** "1h 24m" / "45m" / "—" for null */
const fmtDur = (ms: number | null): string => {
  if (ms === null) return "—";
  const mins = Math.max(0, Math.floor(ms / 60_000));
  const hh = Math.floor(mins / 60);
  const mm = mins % 60;
  if (hh === 0) return `${mm}m`;
  return `${hh}h ${pad(mm)}m`;
};

/** "Today" / "Yesterday" / "Dec 15" / "Dec 15, 2025" */
const dateLabel = (iso: string): string => {
  const today = localDate(new Date());
  const yesterday = localDate(new Date(Date.now() - 86_400_000));
  if (iso === today) return "Today";
  if (iso === yesterday) return "Yesterday";
  const d = new Date(`${iso}T00:00:00`);
  const opts: Intl.DateTimeFormatOptions =
    d.getFullYear() === new Date().getFullYear()
      ? { month: "short", day: "numeric" }
      : { month: "short", day: "numeric", year: "numeric" };
  return d.toLocaleDateString([], opts);
};

const shortDate = (d: Date): string =>
  d.toLocaleDateString([], { month: "short", day: "numeric" });

/** "Trinoma → Mall of Asia", or the single end when both are the same */
const routeLabel = (t: Trip): string => {
  if (t.origin && t.destination && t.origin !== t.destination)
    return `${t.origin} → ${t.destination}`;
  return t.origin || t.destination || "—";
};

/**
 * scheduled counts as in-transit too: tripService.create used to force
 * 'scheduled' even for trips started live from the DTR page, so an open trip
 * can still carry that status in the database.
 */
const isActiveTrip = (t: Trip): boolean =>
  t.status === "in_progress" || t.status === "scheduled";

/* -------------------------------------------------------------------------- */
/* Page                                                                       */
/* -------------------------------------------------------------------------- */

export default function DriverTripsPage() {
  const { user } = useAuth();
  const [trips, setTrips] = useState<Trip[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [, setTick] = useState(0);

  /* Live clock so the in-transit elapsed time keeps counting */
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(id);
  }, []);

  const load = useCallback(async () => {
    if (!user?.id) return;
    setLoading(true);
    setError(null);
    try {
      // RLS policy "Users can view own trips" scopes this to the signed-in driver
      setTrips(await tripService.getByDriver(user.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load trips");
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    void load();
  }, [load]);

  const { active, recent, rangeLabel } = useMemo(() => {
    const list = trips ?? [];
    const now = new Date();
    const cutoff = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 13);
    const cutoffIso = localDate(cutoff);

    const departureMs = (t: Trip): number =>
      tripMoment(t.departure_date, t.departure_time)?.getTime() ?? 0;

    // Open trips surface first regardless of age, oldest start first
    const act = list.filter(isActiveTrip).sort((a, b) => departureMs(a) - departureMs(b));

    // Everything else from the last 2 weeks, newest first
    const rec = list
      .filter((t) => !isActiveTrip(t) && (datePart(t.departure_date) ?? "") >= cutoffIso)
      .sort((a, b) => departureMs(b) - departureMs(a));

    return {
      active: act,
      recent: rec,
      rangeLabel: `${shortDate(cutoff)} – ${shortDate(now)}`,
    };
  }, [trips]);

  return (
    <>
      <DriverHeader title="Trips" subtitle={rangeLabel} />
      <main className="mx-auto max-w-md space-y-5 p-4 pb-24">
        {error && (
          <Card className="border-rose-200 bg-rose-50 p-5">
            <p className="text-sm font-medium text-rose-700">{error}</p>
            <button
              type="button"
              onClick={load}
              className="mt-3 rounded-xl border border-rose-300 bg-white px-4 py-2 text-sm font-semibold text-rose-700 transition hover:bg-rose-50"
            >
              Try again
            </button>
          </Card>
        )}

        {!error && trips === null && (
          <Card className="p-5">
            <div className="space-y-3">
              <div className="h-5 w-40 animate-pulse rounded bg-zinc-100" />
              <div className="h-4 w-56 animate-pulse rounded bg-zinc-100" />
              <div className="h-4 w-32 animate-pulse rounded bg-zinc-100" />
            </div>
          </Card>
        )}

        {!error &&
          active.map((t) => {
            const start = tripMoment(t.departure_date, t.departure_time);
            const elapsed = start ? Date.now() - start.getTime() : null;
            return (
              <Card key={t.id} className="border-blue-200 bg-blue-50 p-5">
                <div className="flex justify-between">
                  <div className="min-w-0">
                    <Badge tone="blue">In Transit</Badge>
                    <h2 className="mt-3 text-lg font-bold">{t.purpose || "Trip"}</h2>
                    <p className="truncate text-sm text-zinc-500">{routeLabel(t)}</p>
                  </div>
                  <Icon name="fa-truck" className="text-2xl text-blue-600" />
                </div>
                <div className="mt-5 grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <div className="text-xs text-zinc-400">Started</div>
                    <div className="mono font-semibold">
                      {start ? fmtClock(start) : "—"}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-zinc-400">Elapsed</div>
                    <div className="mono font-semibold">{fmtDur(elapsed)}</div>
                  </div>
                </div>
              </Card>
            );
          })}

        {!error && trips !== null && active.length === 0 && (
          <Card className="bg-zinc-50 p-4 text-center text-sm text-zinc-400">
            No trip in progress — start one from the Driver DTR page.
          </Card>
        )}

        {!error && (
          <Card className="p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-bold">Recent Trips</h2>
              <button
                type="button"
                onClick={load}
                disabled={loading}
                aria-label="Refresh trips"
                className="grid h-8 w-8 place-items-center rounded-full text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-600 disabled:opacity-50"
              >
                <Icon
                  name={loading ? "fa-circle-notch fa-spin" : "fa-redo"}
                  className="text-sm"
                />
              </button>
            </div>

            {recent.length === 0 ? (
              <div className="py-8 text-center">
                <Icon name="fa-route" className="text-3xl text-zinc-300" />
                <p className="mt-3 text-sm text-zinc-400">
                  No trips in the last 2 weeks
                </p>
              </div>
            ) : (
              recent.map((t) => {
                const start = tripMoment(t.departure_date, t.departure_time);
                const end =
                  t.status === "completed"
                    ? tripMoment(t.arrival_date, t.arrival_time)
                    : null;
                const dur =
                  start && end ? end.getTime() - start.getTime() : null;
                const depIso = datePart(t.departure_date) ?? "";
                return (
                  <div
                    key={t.id}
                    className="border-t border-zinc-100 py-4 first:border-0"
                  >
                    <div className="flex justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="truncate text-sm font-semibold">
                            {t.purpose || "Trip"}
                          </span>
                          {t.status === "cancelled" && (
                            <Badge tone="rose">Cancelled</Badge>
                          )}
                        </div>
                        <div className="truncate text-xs text-zinc-400">
                          {routeLabel(t)} · {dateLabel(depIso)} ·{" "}
                          {start ? fmtClock(start) : "—"}
                          {end ? ` – ${fmtClock(end)}` : ""}
                        </div>
                      </div>
                      <span className="mono whitespace-nowrap text-sm font-semibold">
                        {fmtDur(dur)}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </Card>
        )}
      </main>
    </>
  );
}
