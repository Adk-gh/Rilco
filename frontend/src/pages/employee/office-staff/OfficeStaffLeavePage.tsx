import PageShell from "../../../components/common/PageShell";
import {
  Badge,
  Button,
  Card,
  Input,
  Label,
  Select,
} from "../../../components/common/ui";
export default function OfficeStaffLeavePage() {
  return (
    <PageShell
      persona="employee"
      title="Leave Application"
      subtitle="Submit and track your leave requests"
    >
      <div className="mb-6 grid gap-3 md:grid-cols-4">
        {[
          ["SIL", "5"],
          ["Vacation", "8"],
          ["Sick", "7"],
          ["Emergency", "3"],
        ].map((x) => (
          <Card key={x[0]} className="p-4">
            <div className="text-xs text-zinc-500">{x[0]} Leave</div>
            <div className="mt-2 text-2xl font-bold">
              {x[1]}{" "}
              <span className="text-xs font-normal text-zinc-400">days</span>
            </div>
          </Card>
        ))}
      </div>
      <div className="grid gap-6 xl:grid-cols-2">
        <Card className="p-6">
          <h2 className="mb-5 font-bold">New Leave Request</h2>
          <form className="space-y-4" onSubmit={(e) => e.preventDefault()}>
            <div>
              <Label>Leave type</Label>
              <Select className="w-full">
                <option>Vacation Leave</option>
                <option>Sick Leave</option>
                <option>Emergency Leave</option>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Start date</Label>
                <Input type="date" />
              </div>
              <div>
                <Label>End date</Label>
                <Input type="date" />
              </div>
            </div>
            <div>
              <Label>Reason</Label>
              <textarea className="min-h-28 w-full rounded-xl border border-zinc-200 p-3 text-sm" />
            </div>
            <div>
              <Label>Attachment</Label>
              <Input type="file" />
            </div>
            <Button className="w-full bg-zinc-900 text-white">
              Submit Request
            </Button>
          </form>
        </Card>
        <Card className="p-6">
          <h2 className="mb-5 font-bold">Recent Requests</h2>
          {[
            ["Vacation Leave", "Sep 3–5", "Pending"],
            ["Sick Leave", "Jul 18", "Approved"],
            ["Emergency Leave", "May 2", "Approved"],
          ].map((x) => (
            <div
              key={x[1]}
              className="flex items-center justify-between border-t border-zinc-100 py-4 first:border-0"
            >
              <div>
                <div className="text-sm font-semibold">{x[0]}</div>
                <div className="text-xs text-zinc-400">{x[1]}</div>
              </div>
              <Badge tone={x[2] === "Pending" ? "amber" : "emerald"}>
                {x[2]}
              </Badge>
            </div>
          ))}
        </Card>
      </div>
    </PageShell>
  );
}
