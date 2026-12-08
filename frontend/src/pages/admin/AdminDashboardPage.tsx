import PageShell from "../../components/common/PageShell";
import { Badge, Button, Card, Icon } from "../../components/common/ui";
const stats = [
  ["Total Employees", "128", "fa-users", "zinc"],
  ["Present Today", "104", "fa-user-check", "emerald"],
  ["Absent Today", "8", "fa-user-xmark", "rose"],
  ["Pending Leaves", "6", "fa-calendar-check", "amber"],
] as const;
const attendance = [
  ["Angela Santos", "Office Staff", "07:54 AM", "05:06 PM", "On Time"],
  ["Marco Reyes", "Driver", "08:11 AM", "—", "Late"],
  ["Paolo Cruz", "Safety Officer", "07:48 AM", "—", "On Site"],
  ["Nina Lopez", "Engineer", "—", "—", "Absent"],
];
export default function AdminDashboardPage() {
  return (
    <PageShell title="Dashboard" subtitle="Monday, August 31, 2026">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {stats.map(([l, v, i, t]) => (
          <Card key={l} className="p-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-semibold text-zinc-500">{l}</p>
                <p className="mt-3 text-3xl font-bold">{v}</p>
              </div>
              <div
                className={`grid h-10 w-10 place-items-center rounded-xl ${t === "emerald" ? "bg-emerald-50 text-emerald-600" : t === "rose" ? "bg-rose-50 text-rose-600" : t === "amber" ? "bg-amber-50 text-amber-600" : "bg-zinc-100 text-zinc-700"}`}
              >
                <Icon name={i} />
              </div>
            </div>
          </Card>
        ))}
      </div>
      <Card className="my-6 flex flex-wrap items-center gap-3 p-4">
        <span className="mr-2 text-xs font-bold uppercase tracking-widest text-zinc-400">
          Quick Actions
        </span>
        <Button>
          <Icon name="fa-user-plus" className="mr-2" />
          Add Employee
        </Button>
        <Button className="border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50">
          <Icon name="fa-file-export" className="mr-2" />
          Export DTR
        </Button>
        <Button className="border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50">
          <Icon name="fa-building" className="mr-2" />
          New Project
        </Button>
      </Card>
      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-zinc-100 p-5">
            <div>
              <h2 className="font-bold">Today's Attendance</h2>
              <p className="text-xs text-zinc-400">Latest employee activity</p>
            </div>
            <button className="text-sm font-semibold">View all</button>
          </div>
          <table className="w-full text-left text-sm">
            <thead className="bg-zinc-50 text-[10px] uppercase tracking-widest text-zinc-400">
              <tr>
                <th className="px-5 py-3">Employee</th>
                <th>Time In</th>
                <th>Time Out</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {attendance.map((r, i) => (
                <tr className="border-t border-zinc-100" key={r[0]}>
                  <td className="px-5 py-4">
                    <div className="font-semibold">{r[0]}</div>
                    <div className="text-xs text-zinc-400">{r[1]}</div>
                  </td>
                  <td className="mono">{r[2]}</td>
                  <td className="mono">{r[3]}</td>
                  <td>
                    <Badge
                      tone={
                        i === 0 || i === 2
                          ? "emerald"
                          : i === 1
                            ? "amber"
                            : "rose"
                      }
                    >
                      {r[4]}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
        <Card className="p-5">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="font-bold">Pending Leaves</h2>
              <p className="text-xs text-zinc-400">Requires your review</p>
            </div>
            <Badge tone="amber">6 requests</Badge>
          </div>
          {[
            ["Carla Mendoza", "Vacation", "Sep 3–5"],
            ["Jerome Tan", "Sick Leave", "Sep 1"],
            ["Liza Ramos", "Emergency", "Aug 31"],
          ].map((x) => (
            <div
              key={x[0]}
              className="border-t border-zinc-100 py-4 first:border-0"
            >
              <div className="flex justify-between">
                <div>
                  <div className="text-sm font-semibold">{x[0]}</div>
                  <div className="text-xs text-zinc-400">
                    {x[1]} · {x[2]}
                  </div>
                </div>
                <div className="flex gap-2">
                  <button className="h-8 w-8 rounded-lg bg-emerald-50 text-emerald-600">
                    <Icon name="fa-check" />
                  </button>
                  <button className="h-8 w-8 rounded-lg bg-rose-50 text-rose-600">
                    <Icon name="fa-xmark" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </Card>
      </div>
    </PageShell>
  );
}
