import { useEffect, useState } from "react";
import PageShell from "../../../components/common/PageShell";
import {
  Badge,
  Card,
  Icon,
  Input,
  Select,
} from "../../../components/common/ui";
import employeeService from "../../../services/employee.service";
import dtrService from "../../../services/dtr.service";
import type { Employee } from "../../../types/employee.types";

type WorkerStatus = "on_site" | "off_site" | "late" | "absent";

type StatusConfig = {
  tone: "emerald" | "blue" | "orange" | "rose" | "zinc" | "amber";
  label: string;
};

type WorkerWithStatus = Employee & {
  last_punch?: string;
  current_status: WorkerStatus;
};

export default function SafetyOfficerDashboardPage() {
  const [workers, setWorkers] = useState<WorkerWithStatus[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [siteFilter, setSiteFilter] = useState("All Sites");
  const [sites, setSites] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        // Get safety officers' assigned workers
        const assignedWorkers = await employeeService.getSafetyWorkers();

        // Get active shift punches for current user (across dates)
        const today = new Date().toISOString().split("T")[0];
        const dtrData = await dtrService.getActiveShiftPunches();

        // Get sites for filter dropdown
        const sitesData = await dtrService.getSitesForCurrentUser().catch(() => ({ sites: [] }));
        setSites(sitesData.sites.map((s: { name: string }) => s.name));

        // Build worker list with DTR status from active punches
        const workerWithStatus = assignedWorkers.map((worker) => {
          const punch = dtrData.punches.find((p: any) => p.employee_id === worker.employee_id);
          const status = determineStatus(punch, today);
          return {
            ...worker,
            current_status: status,
            last_punch: punch?.time || "—",
          } as WorkerWithStatus;
        });

        setWorkers(workerWithStatus);
      } catch (err: any) {
        setError(err.message || "Failed to load dashboard data");
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  const determineStatus = (punch: any, today: string): WorkerStatus => {
    if (!punch || !punch.time) return "absent";
    const punchDate = punch.time.split("T")[0];
    if (punchDate !== today) return "off_site";
    // If punch has time_in and it's within working hours (before 8:30 AM), they're on site
    if (!punch.time_in) return "absent";
    const hour = new Date(punch.time_in).getHours();
    const min = new Date(punch.time_in).getMinutes();
    if (hour > 8 || (hour === 8 && min > 30)) {
      return "late";
    }
    return "on_site";
  };

  const getStatusConfig = (status: WorkerStatus): StatusConfig => {
    switch (status) {
      case "on_site": return { tone: "emerald", label: "On Site" };
      case "off_site": return { tone: "blue", label: "Off Site" };
      case "late": return { tone: "orange", label: "Late" };
      case "absent": return { tone: "rose", label: "Absent" };
    }
  };

  const filteredWorkers = workers.filter((w) => {
    const matchesSearch = w.full_name.toLowerCase().includes(search.toLowerCase()) ||
                          w.employee_id.toLowerCase().includes(search.toLowerCase());
    const matchesSite = siteFilter === "All Sites" || w.site === siteFilter;
    return matchesSearch && matchesSite;
  });

  // Calculate stats from actual data
  const onSiteCount = filteredWorkers.filter(w => w.current_status === "on_site").length;
  const lateCount = filteredWorkers.filter(w => w.current_status === "late").length;
  const absentCount = filteredWorkers.filter(w => w.current_status === "absent").length;

  if (loading) {
    return (
      <PageShell>
        <div className="py-12 text-center">Loading dashboard...</div>
      </PageShell>
    );
  }

  if (error) {
    return (
      <PageShell>
        <div className="py-12 text-center text-rose-600">{error}</div>
      </PageShell>
    );
  }

  return (
    <PageShell>
      <div className="mb-6 grid gap-4 md:grid-cols-3">
        <Card className="bg-zinc-900 p-6 text-white">
          <div className="text-xs uppercase tracking-widest text-zinc-400">
            On-Site Now
          </div>
          <div className="mt-3 text-4xl font-bold">{onSiteCount}</div>
          <p className="mt-2 text-sm text-zinc-400">
            Across {siteFilter === "All Sites" ? "all sites" : siteFilter}
          </p>
        </Card>
        <Card className="p-6">
          <div className="flex justify-between">
            <div>
              <div className="text-xs uppercase tracking-widest text-zinc-400">
                Active Overtime / Late
              </div>
              <div className="mt-3 text-4xl font-bold text-orange-600">{lateCount}</div>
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
              <div className="mt-3 text-4xl font-bold text-rose-600">{absentCount}</div>
            </div>
            <Icon name="fa-user-xmark" className="text-xl text-rose-400" />
          </div>
        </Card>
      </div>
      <Card className="mb-6 p-5">
        <div className="grid gap-3 md:grid-cols-[1fr_auto]">
          <Input
            placeholder="Search worker..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <Select value={siteFilter} onChange={(e) => setSiteFilter(e.target.value as string)}>
            <option>All Sites</option>
            {sites.map((site) => (
              <option key={site} value={site}>{site}</option>
            ))}
          </Select>
        </div>
      </Card>
      <Card className="overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-zinc-50 text-[10px] uppercase tracking-widest text-zinc-400">
            <tr>
              <th className="px-5 py-3">Worker</th>
              <th>Site / Location</th>
              <th>Employee ID</th>
              <th>Time In</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {filteredWorkers.map((worker, _i) => {
              const status = getStatusConfig(worker.current_status);
              return (
                <tr key={worker.id} className="border-t border-zinc-100">
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-2">
                      {worker.full_name}
                      {worker.site && <span className="text-xs text-zinc-400">({worker.site})</span>}
                    </div>
                  </td>
                  <td className="px-5 py-4">{worker.site || "-"}</td>
                  <td className="px-5 py-4 mono text-zinc-500">{worker.employee_id}</td>
                  <td className="px-5 py-4 mono">{worker.last_punch || "—"}</td>
                  <td className="px-5 py-4">
                    <Badge tone={status.tone}>{status.label}</Badge>
                  </td>
                </tr>
              );
            })}
            {filteredWorkers.length === 0 && (
              <tr>
                <td colSpan={5} className="py-8 text-center text-zinc-400">
                  No workers found
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </Card>
    </PageShell>
  );
}