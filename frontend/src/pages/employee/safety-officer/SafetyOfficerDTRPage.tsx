import PageShell from "../../../components/common/PageShell";
import { Badge, Button, Card, Icon, Input, Select } from "../../../components/common/ui";
import { useAuth } from "../../../hooks/useAuth";
import { useSafetyOfficerDTR } from "../../../hooks/useSafetyOfficerDTR";

interface WorkerTimeEntry {
  id: string;
  employee_id: string;
  full_name: string;
  employee_id_code: string;
  clock_in_time?: string;
  clock_out_time?: string;
  break_start?: string;
  break_end?: string;
  total_hours?: number;
  status?: string;
}

export default function SafetyOfficerDTRPage() {
  const { user } = useAuth();
  const { workers, loading, punchIn, punchOut } = useSafetyOfficerDTR();

  if (loading) {
    return (
      <PageShell
        persona="employee"
        title="My Time Clock"
        subtitle="Loading workers..."
      >
        <div className="h-64 flex items-center justify-center">
          <span>Loading workers assigned to you...</span>
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell
      persona="employee"
      title="Time Clock"
      subtitle={`Your assigned workers - ${user?.full_name || ''}`}
    >
      <div className="mb-6 grid gap-4 md:grid-cols-3">
        <Card className="p-6">
          <div className="text-xs uppercase tracking-widest text-zinc-400">Status</div>
          <div className="mt-3 text-3xl font-bold text-emerald-600">On Site</div>
          <p className="mt-1 text-sm text-zinc-500">Clocked in at 07:52 AM</p>
        </Card>
        <Card className="p-6">
          <div className="text-xs uppercase tracking-widest text-zinc-400">Today's Hours</div>
          <div className="mt-3 text-3xl font-bold">8h 15m</div>
          <p className="mt-1 text-sm text-zinc-500">Target: 8h 00m</p>
        </Card>
        <Card className="p-6">
          <div className="text-xs uppercase tracking-widest text-zinc-400">This Week</div>
          <div className="mt-3 text-3xl font-bold">32h 45m</div>
          <p className="mt-1 text-sm text-zinc-500">Target: 40h 00m</p>
        </Card>
      </div>

      <Card className="mb-6 p-6">
        <h2 className="mb-4 font-bold">Quick Actions</h2>
        <div className="grid gap-3 md:grid-cols-4">
          <Button
            onClick={() => punchIn(workers?.[0]?.employee_id || '')}
            className="bg-emerald-600 text-white"
            disabled={!workers || workers.length === 0}
          >
            <Icon name="fa-circle" className="mr-2 text-emerald-300" />
            Time In
          </Button>
          <Button
            onClick={() => punchOut(workers?.[0]?.employee_id || '')}
            className="bg-rose-600 text-white"
            disabled={!workers || workers.length === 0}
          >
            <Icon name="fa-circle" className="mr-2 text-rose-300" />
            Time Out
          </Button>
          <Button className="bg-amber-600 text-white">
            <Icon name="fa-circle" className="mr-2 text-amber-300" />
            Break Start
          </Button>
          <Button className="bg-blue-600 text-white">
            <Icon name="fa-circle" className="mr-2 text-blue-300" />
            Break End
          </Button>
        </div>
      </Card>

      <Card className="mb-6 p-5">
        <div className="grid gap-3 md:grid-cols-[1fr_auto_auto]">
          <Input placeholder="Search date..." />
          <Select>
            <option>This Month</option>
            <option>Last Month</option>
            <option>Custom Range</option>
          </Select>
          <Button variant="outline">Filter</Button>
        </div>
      </Card>

      <Card className="overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-zinc-50 text-[10px] uppercase tracking-widest text-zinc-400">
            <tr>
              <th className="px-5 py-3">Worker</th>
              <th className="mono">Time In</th>
              <th className="mono">Time Out</th>
              <th className="mono">Break</th>
              <th className="mono font-medium">Total</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {workers.map((worker) => {
              const timeIn = worker.clock_in_time || 'Not clocked in';
              const timeOut = worker.clock_out_time || '—';
              const breakTime = worker.break_start || '—';
              const totalHours = worker.total_hours || '—';
              const status = worker.status || 'Present';

              return (
                <tr key={worker.id} className="border-t border-zinc-100">
                  <td className="px-5 py-4 font-semibold">{worker.full_name}</td>
                  <td className="mono">{timeIn}</td>
                  <td className="mono">{timeOut}</td>
                  <td className="mono">{breakTime}</td>
                  <td className="mono font-medium">{totalHours}</td>
                  <td>
                      <Badge
                        tone={
                          status === "Overtime"
                            ? "orange"
                            : status === "Complete"
                            ? "emerald"
                            : "amber"
                        }
                      >
                        {status}
                      </Badge>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>
    </PageShell>
  );
}