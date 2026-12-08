import { useState } from "react";
import PageShell from "../../../components/common/PageShell";
import { Button, Card, Icon } from "../../../components/common/ui";
export default function OfficeStaffDTRPage() {
  const [times, setTimes] = useState<Record<string, string>>({});
  const punch = (k: string) =>
    setTimes((v) => ({
      ...v,
      [k]: new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
    }));
  const labels = ["AM IN", "AM OUT", "PM IN", "PM OUT", "OT IN", "OT OUT"];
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
                Record your attendance for today
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {labels.map((l) => (
                <button
                  key={l}
                  onClick={() => punch(l)}
                  className="rounded-2xl border border-zinc-200 p-5 text-left hover:bg-zinc-50"
                >
                  <div className="text-[10px] font-bold tracking-widest text-zinc-400">
                    {l}
                  </div>
                  <div className="mono mt-2 text-lg font-semibold">
                    {times[l] || "--:--"}
                  </div>
                </button>
              ))}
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
    </PageShell>
  );
}
