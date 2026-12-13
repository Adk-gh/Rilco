import { useState, useEffect } from "react";
import PageShell from "../../../components/common/PageShell";
import { Button, Card, Icon } from "../../../components/common/ui";
import SelfiePunchSheet, { Punch, Site } from "../../../components/common/SelfiePunchSheet";
import { supabase } from "../../../services/supabase";

// TODO: replace with your real office coordinates (these are placeholders).
const OFFICE_SITES: Site[] = [{ name: "Head Office", lat: 14.5547, lng: 121.0244 }];

// How close (in meters) staff must be to the office to count as "on site".
const OFFICE_RADIUS_M = 150;

// false = allow the punch but flag it as "outside site"
// true  = block the selfie button unless the staff is inside the radius
const ENFORCE_GEOFENCE = false;

const LABELS = ["AM IN", "AM OUT", "PM IN", "PM OUT", "OT IN", "OT OUT"];

export default function OfficeStaffDTRPage() {
  const [punches, setPunches] = useState<Record<string, Punch>>({});
  const [activeLabel, setActiveLabel] = useState<string | null>(null);
  const [employeeId, setEmployeeId] = useState<string>("");
  const [employeeName, setEmployeeName] = useState<string>("");

  // Fetch employee info from employee_profiles on mount
  useEffect(() => {
    async function fetchEmployeeInfo() {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        const { data: profile, error: profileError } = await supabase
          .from('employee_profiles')
          .select('employee_id, full_name')
          .eq('id', user.id)
          .single();

        if (profileError) throw profileError;
        setEmployeeId(profile.employee_id || '');
        setEmployeeName(profile.full_name || '');
      } catch (err) {
        console.error('Failed to fetch employee info:', err);
        setEmployeeId('EMP-');
        setEmployeeName('Employee');
      }
    }
    fetchEmployeeInfo();
  }, []);

  return (
    <PageShell
      persona="employee"
      title="My Attendance"
      subtitle="Monday, August 31, 2026"
    >
      <div className="grid gap-6 xl:grid-cols-[.9fr_1.4fr]">
        <div className="space-y-5">
          <Card className="p-6">
            <div className="mb-5">
              <h2 className="font-bold">Time Clock</h2>
              <p className="text-sm text-zinc-500">
                Take a selfie at the office to record your attendance
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {LABELS.map((l) => {
                const p = punches[l];
                return (
                  <button
                    key={l}
                    onClick={() => setActiveLabel(l)}
                    disabled={!!p}
                    className="rounded-2xl border border-zinc-200 p-5 text-left hover:bg-zinc-50 disabled:opacity-100 disabled:hover:bg-transparent"
                  >
                    <div className="text-[10px] font-bold tracking-widest text-zinc-400">
                      {l}
                    </div>
                    <div className="mono mt-2 text-lg font-semibold">
                      {p ? p.time : "--:--"}
                    </div>
                    {p ? (
                      <div className="mt-3 flex items-center gap-2">
                        <img
                          src={p.photo}
                          alt={`${l} selfie`}
                          className="h-9 w-9 rounded-lg object-cover"
                        />
                        <span
                          className={`text-[11px] font-medium ${
                            p.withinSite ? "text-emerald-600" : "text-amber-600"
                          }`}
                        >
                          {p.withinSite ? p.siteName : "Outside site"}
                        </span>
                        {employeeId && (
                          <span className="text-xs text-zinc-300 ml-2">ID: {employeeId}</span>
                        )}
                      </div>
                    ) : (
                      <div className="mt-3 text-[11px] text-zinc-400">Tap to take selfie</div>
                    )}
                  </button>
                );
              })}
            </div>
          </Card>
          <Card className="bg-zinc-900 p-6 text-white">
            <div className="text-xs uppercase tracking-widest text-zinc-400">
              Today’s Summary
            </div>
            <div className="mono mt-3 text-4xl font-semibold">8h 12m</div>
            <div className="mt-4 flex justify-between text-sm text-zinc-300">
              <span>Regular 8h</span>
              <span>OT 12m</span>
            </div>
          </Card>
        </div>
        <Card className="overflow-hidden">
          <div className="border-b border-zinc-100 p-5">
            <h2 className="font-bold">Weekly Overview</h2>
            <p className="text-sm text-zinc-500">August 24–30, 2026</p>
          </div>
          <table className="w-full text-left text-sm">
            <thead className="bg-zinc-50 text-[10px] uppercase tracking-widest text-zinc-400">
              <tr>
                <th className="px-5 py-3">Day</th>
                <th>Time In</th>
                <th>Time Out</th>
                <th>Regular</th>
                <th>OT</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {[
                ["Monday", "07:55", "17:05", "8.0", "0.2"],
                ["Tuesday", "08:02", "17:00", "8.0", "0"],
                ["Wednesday", "07:48", "18:15", "8.0", "1.3"],
                ["Thursday", "08:00", "17:03", "8.0", "0"],
                ["Friday", "07:57", "17:01", "8.0", "0"],
              ].map((r) => (
                <tr key={r[0]} className="border-t border-zinc-100">
                  <td className="px-5 py-4 font-semibold">{r[0]}</td>
                  {r.slice(1).map((x, i) => (
                    <td key={i} className="mono">
                      {x}
                    </td>
                  ))}
                  <td className="text-emerald-600">Complete</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>

      {activeLabel && (
        <SelfiePunchSheet
          label={activeLabel}
          sites={OFFICE_SITES}
          radiusM={OFFICE_RADIUS_M}
          enforceGeofence={ENFORCE_GEOFENCE}
          employeeId={employeeId}
          employeeName={employeeName}
          onCancel={() => setActiveLabel(null)}
          onConfirm={(p) => {
            // Send p to your API here (label, iso, photo, lat, lng, accuracy, siteName, distance, withinSite)
            setPunches((v) => ({ ...v, [p.label]: p }));
            setActiveLabel(null);
          }}
        />
      )}
    </PageShell>
  );
}