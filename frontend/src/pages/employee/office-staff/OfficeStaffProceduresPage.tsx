import PageShell from "../../../components/common/PageShell";
import {
  Badge,
  Button,
  Card,
  Icon,
  Input,
} from "../../../components/common/ui";
export default function OfficeStaffProceduresPage() {
  return (
    <PageShell
      persona="employee"
      title="Company Procedures"
      subtitle="Access current policies and operating procedures"
    >
      <Input className="mb-5" placeholder="Search procedures..." />
      <Card className="overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-zinc-900 text-[10px] uppercase tracking-widest text-white">
            <tr>
              <th className="px-5 py-4">Document</th>
              <th>Department</th>
              <th>Updated</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {[
              [
                "Attendance and Timekeeping Policy",
                "Human Resources",
                "Aug 12, 2026",
              ],
              ["Site Safety Protocol", "Safety", "Aug 2, 2026"],
              ["Vehicle Dispatch Procedure", "Logistics", "Jul 20, 2026"],
            ].map((x) => (
              <tr key={x[0]} className="border-t border-zinc-100">
                <td className="px-5 py-4">
                  <Icon name="fa-file-pdf" className="mr-3 text-rose-500" />
                  <span className="font-semibold">{x[0]}</span>
                </td>
                <td>
                  <Badge>{x[1]}</Badge>
                </td>
                <td>{x[2]}</td>
                <td className="pr-5 text-right">
                  <Button className="border border-zinc-200 bg-white text-zinc-700">
                    View PDF
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </PageShell>
  );
}
