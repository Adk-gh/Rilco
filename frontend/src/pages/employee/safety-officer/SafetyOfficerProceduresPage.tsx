import PageShell from "../../../components/common/PageShell";
import { Badge, Button, Card, Icon, Input, Select } from "../../../components/common/ui";

export default function SafetyOfficerProceduresPage() {
  return (
    <PageShell
      persona="employee"
      title="Safety Procedures"
      subtitle="Create, manage, and distribute safety protocols and procedures"
    >
      <div className="mb-6 flex items-center justify-between">
        <Input className="w-72" placeholder="Search safety procedures..." />
        <Button className="bg-zinc-900 text-white">
          <Icon name="fa-plus" className="mr-2" />
          New Procedure
        </Button>
      </div>

      <Card className="overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-zinc-900 text-[10px] uppercase tracking-widest text-white">
            <tr>
              <th className="px-5 py-4">Procedure</th>
              <th>Category</th>
              <th>Version</th>
              <th>Last Updated</th>
              <th>Status</th>
              <th className="pr-5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {[
              [
                "Site Safety Protocol - General",
                "General Safety",
                "v2.1",
                "Nov 15, 2026",
                "Published",
              ],
              [
                "Working at Heights Procedure",
                "High Risk",
                "v1.3",
                "Oct 28, 2026",
                "Published",
              ],
              [
                "Confined Space Entry Protocol",
                "High Risk",
                "v1.0",
                "Dec 1, 2026",
                "Draft",
              ],
              [
                "PPE Requirements by Task",
                "Personal Protection",
                "v3.0",
                "Sep 20, 2026",
                "Published",
              ],
              [
                "Emergency Response Plan",
                "Emergency",
                "v1.5",
                "Aug 10, 2026",
                "Under Review",
              ],
              [
                "Hot Work Permit Procedure",
                "High Risk",
                "v2.0",
                "Jul 5, 2026",
                "Published",
              ],
              [
                "Chemical Handling & Storage",
                "Hazardous Materials",
                "v1.2",
                "Dec 5, 2026",
                "Draft",
              ],
              [
                "Vehicle Safety & Traffic Management",
                "Transportation",
                "v1.1",
                "Nov 2, 2026",
                "Published",
              ],
            ].map((r) => (
              <tr key={r[0]} className="border-t border-zinc-100">
                <td className="px-5 py-4">
                  <Icon name="fa-file-pdf" className="mr-3 text-rose-500" />
                  <span className="font-semibold">{r[0]}</span>
                </td>
                <td>
                  <Badge tone={r[1] === "High Risk" ? "rose" : r[1] === "Emergency" ? "orange" : "blue"}>
                    {r[1]}
                  </Badge>
                </td>
                <td className="mono text-sm">{r[2]}</td>
                <td>{r[3]}</td>
                <td>
                  <Badge
                    tone={
                      r[4] === "Published" ? "emerald" : r[4] === "Draft" ? "zinc" : "amber"
                    }
                  >
                    {r[4]}
                  </Badge>
                </td>
                <td className="pr-5 text-right">
                  <div className="flex items-center justify-end gap-2">
                    <Button size="sm" variant="ghost">
                      <Icon name="fa-eye" />
                    </Button>
                    <Button size="sm" variant="ghost">
                      <Icon name="fa-pen-to-square" />
                    </Button>
                    <Button size="sm" variant="ghost" className="text-rose-600 hover:bg-rose-50">
                      <Icon name="fa-trash" />
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </PageShell>
  );
}