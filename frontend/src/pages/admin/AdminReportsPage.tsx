import PageShell from "../../components/common/PageShell";
import {
  Button,
  Card,
  Icon,
  Input,
  Label,
  Select,
} from "../../components/common/ui";
const reports = [
  {
    title: "Payroll Hours Export",
    desc: "Regular hours, overtime, night differential, and deductions.",
    icon: "fa-money-check-dollar",
  },
  {
    title: "Daily DTR Log",
    desc: "Detailed punch records for selected dates and departments.",
    icon: "fa-clock-rotate-left",
  },
  {
    title: "Attendance Summary",
    desc: "Present, late, absent, and leave statistics by team.",
    icon: "fa-chart-column",
  },
  {
    title: "Project Labor Report",
    desc: "Hours allocated to every active project and location.",
    icon: "fa-building",
  },
];
export default function AdminReportsPage() {
  return (
    <PageShell
      title="Reports & Exports"
      subtitle="Generate operational and payroll-ready reports"
    >
      <div className="grid gap-5 md:grid-cols-2">
        {reports.map((r) => (
          <Card key={r.title} className="p-6">
            <div className="mb-5 flex items-start gap-4">
              <div className="grid h-12 w-12 place-items-center rounded-2xl bg-zinc-100 text-zinc-700">
                <Icon name={r.icon} />
              </div>
              <div>
                <h2 className="font-bold">{r.title}</h2>
                <p className="mt-1 text-sm text-zinc-500">{r.desc}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>From</Label>
                <Input type="date" defaultValue="2026-08-01" />
              </div>
              <div>
                <Label>To</Label>
                <Input type="date" defaultValue="2026-08-31" />
              </div>
            </div>
            <div className="mt-3">
              <Label>Department</Label>
              <Select className="w-full">
                <option>All Departments</option>
                <option>Administration</option>
                <option>Logistics</option>
                <option>Safety</option>
              </Select>
            </div>
            <Button className="mt-5 w-full bg-zinc-900 text-white">
              <Icon name="fa-download" className="mr-2" />
              Download Report
            </Button>
          </Card>
        ))}
      </div>
    </PageShell>
  );
}
