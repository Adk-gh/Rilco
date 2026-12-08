import { useEffect, useState } from "react";
import DriverHeader from "./DriverHeader";
import { Badge, Button, Card, Icon, Select } from "../../../components/common/ui";

type Leg = {
  id: number;
  project: string;
  location: string;
  start: Date;
  end?: Date;
  ot: boolean;
};

const fmtTime = (d: Date) =>
  d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

const hours = (a: Date, b: Date) =>
  Math.max(0, (b.getTime() - a.getTime()) / 3600000);

export default function DriverDashboardPage() {
  // Shift (attendance) — independent from trips
  const [shiftStart, setShiftStart] = useState<Date | null>(null);
  const [shiftEnd, setShiftEnd] = useState<Date | null>(null);

  // Trips (only allowed while the shift is open)
  const [legs, setLegs] = useState<Leg[]>([]);
  const [active, setActive] = useState<Leg | null>(null);
  const [project, setProject] = useState("Calvin Klein");
  const [location, setLocation] = useState("Mall of Asia");

  const [submitted, setSubmitted] = useState(false);
  const [, tick] = useState(0);

  const onShift = !!shiftStart && !shiftEnd;

  // Live timer while the shift is running
  useEffect(() => {
    if (!onShift) return;
    const t = setInterval(() => tick((v) => v + 1), 1000);
    return () => clearInterval(t);
  }, [onShift]);

  const now = new Date();

  // Totals
  const shiftHours = shiftStart ? hours(shiftStart, shiftEnd || now) : 0;
  const tripHours =
    legs.reduce((s, l) => s + hours(l.start, l.end || now), 0) +
    (active ? hours(active.start, now) : 0);
  const standbyHours = Math.max(0, shiftHours - tripHours);

  // Shift actions
  const timeIn = () => {
    setShiftStart(new Date());
    setShiftEnd(null);
  };

  const timeOut = () => {
    const end = new Date();
    // Close any trip that's still running
    if (active) {
      setLegs((v) => [...v, { ...active, end }]);
      setActive(null);
    }
    setShiftEnd(end);
  };

  // Trip actions
  const startTrip = () => {
    if (!onShift) return;
    setActive({
      id: Date.now(),
      project,
      location,
      start: new Date(),
      ot: false,
    });
  };

  const endTrip = () => {
    if (!active) return;
    setLegs((v) => [...v, { ...active, end: new Date() }]);
    setActive(null);
  };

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
      <main className="mx-auto max-w-md space-y-5 p-4 pb-24">
        {/* ───────── Shift card: Time In / Time Out ───────── */}
        {!shiftStart && (
          <Card className="p-5">
            <div className="mb-4">
              <h2 className="font-bold">Start Your Shift</h2>
              <p className="text-sm text-zinc-500">
                Time in as soon as you arrive. You can start a trip once
                assigned.
              </p>
            </div>
            <Button onClick={timeIn} className="w-full bg-zinc-900 text-white">
              <Icon name="fa-right-to-bracket" className="mr-2" />
              Time In
            </Button>
          </Card>
        )}

        {onShift && shiftStart && (
          <Card className="border-emerald-200 bg-emerald-50 p-5">
            <div className="flex justify-between">
              <div>
                <span className="inline-block rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                  On Duty
                </span>
                <h2 className="mt-3 font-bold">Timed in at {fmtTime(shiftStart)}</h2>
                <p className="text-sm text-zinc-500">
                  {active ? "Currently on a trip" : "Standing by at the office"}
                </p>
              </div>
              <Icon
                name="fa-clock"
                className="text-xl text-emerald-600"
              />
            </div>
            <div className="mono my-5 text-4xl font-semibold">
              {shiftHours.toFixed(2)}h
            </div>
            <Button onClick={timeOut} className="w-full bg-zinc-900 text-white">
              <Icon name="fa-right-from-bracket" className="mr-2" />
              Time Out
            </Button>
          </Card>
        )}

        {shiftStart && shiftEnd && (
          <Card className="p-5">
            <span className="inline-block rounded-full bg-zinc-100 px-2.5 py-1 text-xs font-semibold text-zinc-600">
              Shift Completed
            </span>
            <h2 className="mt-3 font-bold">
              {fmtTime(shiftStart)} – {fmtTime(shiftEnd)}
            </h2>
            <p className="text-sm text-zinc-500">
              You've timed out for today. Review your summary below.
            </p>
          </Card>
        )}

        {/* ───────── Trip card (only while on shift) ───────── */}
        {onShift &&
          (active ? (
            <Card className="border-blue-200 bg-blue-50 p-5">
              <div className="flex justify-between">
                <div>
                  <Badge tone="blue">Active Trip</Badge>
                  <h2 className="mt-3 font-bold">{active.project}</h2>
                  <p className="text-sm text-zinc-500">{active.location}</p>
                </div>
                <Icon name="fa-route" className="text-xl text-blue-600" />
              </div>
              <div className="mono my-5 text-4xl font-semibold">
                {hours(active.start, now).toFixed(2)}h
              </div>
              <Button onClick={endTrip} className="w-full bg-white text-zinc-700">
                <Icon name="fa-stop" className="mr-2" />
                End Trip
              </Button>
            </Card>
          ) : (
            <Card className="p-5">
              <div className="mb-4">
                <h2 className="font-bold">Start a Trip</h2>
                <p className="text-sm text-zinc-500">
                  Select your current project and location
                </p>
              </div>
              <div className="space-y-3">
                <Select
                  className="w-full"
                  value={project}
                  onChange={(e) => setProject(e.target.value)}
                >
                  <option>Anne Klein</option>
                  <option>Calvin Klein</option>
                  <option>Lacoste</option>
                  <option>Warehouse</option>
                </Select>
                <Select
                  className="w-full"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                >
                  <option>Trinoma</option>
                  <option>Mall of Asia</option>
                  <option>Uptown Taguig</option>
                  <option>Pasig</option>
                </Select>
                <Button
                  onClick={startTrip}
                  className="w-full bg-zinc-900 text-white"
                >
                  <Icon name="fa-play" className="mr-2" />
                  Start Trip
                </Button>
              </div>
            </Card>
          ))}

        {/* ───────── Trip log ───────── */}
        <Card className="p-5">
          <div className="mb-4 flex justify-between">
            <h2 className="font-bold">Today’s Trip Log</h2>
            <span className="mono text-sm font-semibold">
              {tripHours.toFixed(1)} hrs
            </span>
          </div>

          {legs.length === 0 && !active && (
            <p className="py-2 text-sm text-zinc-400">No trips yet today.</p>
          )}

          {legs.map((l) => (
            <div
              key={l.id}
              className="border-t border-zinc-100 py-4 first:border-0"
            >
              <div className="flex justify-between">
                <div>
                  <div className="text-sm font-semibold">{l.project}</div>
                  <div className="text-xs text-zinc-400">{l.location}</div>
                </div>
                <div className="text-right">
                  <div className="mono text-sm">
                    {fmtTime(l.start)}–{l.end ? fmtTime(l.end) : "…"}
                  </div>
                  <div className="text-xs text-zinc-400">
                    {hours(l.start, l.end || now).toFixed(1)} hrs
                  </div>
                </div>
              </div>
            </div>
          ))}
        </Card>

        {/* ───────── Daily summary ───────── */}
        <Card className="bg-zinc-900 p-5 text-white">
          <div className="text-xs uppercase tracking-widest text-zinc-400">
            Daily Summary
          </div>
          <div className="mono mt-3 text-3xl font-semibold">
            {shiftHours.toFixed(1)} hours
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
            <div>
              <div className="text-xs text-zinc-400">Trip time</div>
              <div className="mono font-semibold">{tripHours.toFixed(1)} hrs</div>
            </div>
            <div>
              <div className="text-xs text-zinc-400">Standby</div>
              <div className="mono font-semibold">
                {standbyHours.toFixed(1)} hrs
              </div>
            </div>
          </div>
          <Button
            onClick={() => setSubmitted(true)}
            disabled={!shiftEnd || submitted}
            className="mt-5 w-full bg-white text-zinc-900 disabled:opacity-50"
          >
            {submitted
              ? "Submitted ✓"
              : shiftEnd
                ? "Submit Daily Record"
                : "Time out to submit"}
          </Button>
        </Card>
      </main>
    </>
  );
}