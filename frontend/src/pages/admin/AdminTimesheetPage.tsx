import { useState } from "react";
import PageShell from "../../components/common/PageShell";
import {
  Badge,
  Button,
  Card,
  Icon,
  Input,
  Select,
} from "../../components/common/ui";
const people = [
  {
    name: "Angela Santos",
    dept: "Administration",
    project: "Head Office",
    hours: [8, 8, 8, 8, 8, 0, 0],
    ot: 2,
    status: "Approved",
  },
  {
    name: "Marco Reyes",
    dept: "Logistics",
    project: "Anne Klein",
    hours: [9, 8.5, 10, 8, 9, 4, 0],
    ot: 6.5,
    status: "Pending",
  },
  {
    name: "Paolo Cruz",
    dept: "Safety",
    project: "Calvin Klein",
    hours: [8, 8, 8, 8, 8, 0, 0],
    ot: 4,
    status: "Approved",
  },
];
export default function AdminTimesheetPage() {
  const [open, setOpen] = useState<string | null>(people[0].name);
  const [query, setQuery] = useState("");
  return (
    <PageShell
      title="Employee Timesheet"
      subtitle="Review, edit, and approve weekly DTR records"
    >
      <Card className="mb-5 flex flex-wrap gap-3 p-4">
        <Input
          className="min-w-64 flex-1"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search employee..."
        />
        <Select>
          <option>Aug 24–30, 2026</option>
          <option>Aug 17–23, 2026</option>
        </Select>
        <Button className="border border-zinc-200 bg-white text-zinc-700">
          <Icon name="fa-download" className="mr-2" />
          Export
        </Button>
        <Button>
          <Icon name="fa-check-double" className="mr-2" />
          Approve All
        </Button>
      </Card>
      <div className="mb-5 grid gap-3 md:grid-cols-4">
        {[
          ["Total Hours", "133.5"],
          ["Overtime", "12.5"],
          ["Employees", "3"],
          ["Pending", "1"],
        ].map((x) => (
          <Card key={x[0]} className="p-4">
            <div className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">
              {x[0]}
            </div>
            <div className="mono mt-2 text-2xl font-semibold">{x[1]}</div>
          </Card>
        ))}
      </div>
      <div className="space-y-4">
        {people
          .filter((p) => p.name.toLowerCase().includes(query.toLowerCase()))
          .map((p) => {
            const total = p.hours.reduce((a, b) => a + b, 0) + p.ot;
            return (
              <Card key={p.name} className="overflow-hidden">
                <button
                  onClick={() => setOpen(open === p.name ? null : p.name)}
                  className="flex w-full items-center justify-between p-5 text-left"
                >
                  <div>
                    <div className="font-bold">{p.name}</div>
                    <div className="text-xs text-zinc-400">
                      {p.dept} · {p.project}
                    </div>
                  </div>
                  <div className="flex items-center gap-5">
                    <div className="text-right">
                      <div className="mono font-semibold">
                        {total.toFixed(1)} hrs
                      </div>
                      <div className="text-xs text-zinc-400">
                        incl. {p.ot} OT
                      </div>
                    </div>
                    <Badge tone={p.status === "Approved" ? "emerald" : "amber"}>
                      {p.status}
                    </Badge>
                    <Icon
                      name={
                        open === p.name ? "fa-chevron-up" : "fa-chevron-down"
                      }
                    />
                  </div>
                </button>
                {open === p.name && (
                  <div className="border-t border-zinc-100 p-5">
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[760px] text-center text-sm">
                        <thead className="bg-zinc-50 text-[10px] uppercase tracking-wider text-zinc-400">
                          <tr>
                            <th className="p-3 text-left">Project</th>
                            {[
                              "Mon",
                              "Tue",
                              "Wed",
                              "Thu",
                              "Fri",
                              "Sat",
                              "Sun",
                              "OT",
                              "Total",
                            ].map((d) => (
                              <th key={d}>{d}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          <tr className="border-t border-zinc-100">
                            <td className="p-3 text-left font-semibold">
                              {p.project}
                            </td>
                            {p.hours.map((h, i) => (
                              <td key={i}>
                                <input
                                  className="mono w-12 rounded-lg border border-zinc-200 p-1.5 text-center"
                                  defaultValue={h}
                                />
                              </td>
                            ))}
                            <td className="mono">{p.ot}</td>
                            <td className="mono font-bold">
                              {total.toFixed(1)}
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                    <div className="mt-4 flex justify-end gap-2">
                      <Button className="border border-zinc-200 bg-white text-zinc-700">
                        Save Changes
                      </Button>
                      <Button className="bg-emerald-600 text-white">
                        Approve Timesheet
                      </Button>
                    </div>
                  </div>
                )}
              </Card>
            );
          })}
      </div>
    </PageShell>
  );
}
