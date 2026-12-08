import PageShell from "../../../components/common/PageShell";
import {
  Badge,
  Card,
  Icon,
  Input,
  Select,
} from "../../../components/common/ui";
export default function SafetyOfficerDashboardPage() {
  return (
    <PageShell
      title="Live Site Roster"
      subtitle="Monitor attendance and workforce status across project sites"
    >
      <div className="mb-6 grid gap-4 md:grid-cols-3">
        <Card className="bg-zinc-900 p-6 text-white">
          <div className="text-xs uppercase tracking-widest text-zinc-400">
            On-Site Now
          </div>
          <div className="mt-3 text-4xl font-bold">47</div>
          <p className="mt-2 text-sm text-zinc-400">
            Across 5 active locations
          </p>
        </Card>
        <Card className="p-6">
          <div className="flex justify-between">
            <div>
              <div className="text-xs uppercase tracking-widest text-zinc-400">
                Active Overtime
              </div>
              <div className="mt-3 text-4xl font-bold text-orange-600">8</div>
            </div>
            <Icon name="fa-clock" className="text-xl text-orange-400" />
          </div>
        </Card>
        <Card className="p-6">
          <div className="flex justify-between">
            <div>
              <div className="text-xs uppercase tracking-widest text-zinc-400">
                Missing / Absent
              </div>
              <div className="mt-3 text-4xl font-bold text-rose-600">5</div>
            </div>
            <Icon name="fa-user-xmark" className="text-xl text-rose-400" />
          </div>
        </Card>
      </div>
      <Card className="mb-6 p-5">
        <div className="grid gap-3 md:grid-cols-[1fr_auto]">
          <Input placeholder="Search worker..." />
          <Select>
            <option>All Sites</option>
            <option>Trinoma</option>
            <option>Mall of Asia</option>
            <option>Uptown Taguig</option>
          </Select>
        </div>
      </Card>
      <Card className="overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-zinc-50 text-[10px] uppercase tracking-widest text-zinc-400">
            <tr>
              <th className="px-5 py-3">Worker</th>
              <th>Project</th>
              <th>Location</th>
              <th>Time In</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {[
              ["Marco Reyes", "Anne Klein", "Trinoma", "07:51 AM", "On Site"],
              [
                "Luis Garcia",
                "Calvin Klein",
                "Mall of Asia",
                "08:03 AM",
                "On Site",
              ],
              [
                "Henry Lim",
                "Warehouse Expansion",
                "Pasig",
                "06:58 AM",
                "Overtime",
              ],
              ["Ramon Diaz", "Lacoste", "Uptown Taguig", "—", "Absent"],
            ].map((r, i) => (
              <tr key={r[0]} className="border-t border-zinc-100">
                <td className="px-5 py-4 font-semibold">{r[0]}</td>
                <td>{r[1]}</td>
                <td>{r[2]}</td>
                <td className="mono">{r[3]}</td>
                <td>
                  <Badge tone={i < 2 ? "emerald" : i === 2 ? "orange" : "rose"}>
                    {r[4]}
                  </Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </PageShell>
  );
}
