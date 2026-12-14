import { useEffect, useState } from "react";
import { useAuth } from "../../../hooks/useAuth";
import { leaveService } from "../../../services/leave.service";
import  PageShell  from "../../../components/common/PageShell";
import {
  Badge,
  Button,
  Card,
  Input,
  Label,
  Select,
  Textarea,
} from "../../../components/common/ui";
import type { LeaveRequest, LeaveFormData, LeaveType, LeaveStatus } from "../../../types/leave.types";
import { toast } from "react-toastify";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

interface EmployeeLeavePageProps {
  /** Role-specific title */
  pageTitle?: string;
  /** Whether the user can approve/reject leave (admin/safety officer) */
  canManageLeave?: boolean;
}

/* -------------------------------------------------------------------------- */
/* EmployeeLeavePage - Shared component for leave management                  */
/* -------------------------------------------------------------------------- */

const LEAVE_TYPES: { value: LeaveType; label: string }[] = [
  { value: "vacation", label: "Vacation Leave" },
  { value: "sick", label: "Sick Leave" },
  { value: "personal", label: "Personal Leave" },
  { value: "emergency", label: "Emergency Leave" },
  { value: "maternity", label: "Maternity Leave" },
  { value: "paternity", label: "Paternity Leave" },
];

const STATUS_COLORS: Record<LeaveStatus, "amber" | "emerald" | "rose" | "zinc"> = {
  pending: "amber",
  approved: "emerald",
  rejected: "rose",
  cancelled: "zinc",
};

export default function EmployeeLeavePage({
  pageTitle = "Leave Application",
  canManageLeave = false
}: EmployeeLeavePageProps) {
  const { user, loading: authLoading } = useAuth();
  const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState<LeaveFormData>({
    leave_type: "vacation",
    start_date: "",
    end_date: "",
    reason: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [leaveBalances, setLeaveBalances] = useState<Record<string, number>>({
    vacation: 15,
    sick: 10,
    personal: 5,
  });

  // Load leave requests on mount
  useEffect(() => {
    if (!authLoading && user) {
      loadLeaveRequests();
    }
  }, [authLoading, user]);

  const loadLeaveRequests = async () => {
    if (!user) return;
    try {
      setIsLoading(true);
      // Fetch leave requests for current employee
      const data = await leaveService.getByEmployee(user.id);
      setLeaveRequests(data);
    } catch (error) {
      console.error("Failed to load leave requests:", error);
      toast.error("Failed to load leave requests");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    if (!formData.start_date || !formData.end_date || !formData.reason.trim()) {
      toast.error("Please fill in all required fields");
      return;
    }

    if (new Date(formData.start_date) > new Date(formData.end_date)) {
      toast.error("Start date must be before end date");
      return;
    }

    try {
      setSubmitting(true);
      await leaveService.create({ ...formData, employee_id: user.id });
      toast.success("Leave request submitted successfully");
      setShowForm(false);
      setFormData({ leave_type: "vacation", start_date: "", end_date: "", reason: "" });
      loadLeaveRequests();
    } catch (error) {
      console.error("Failed to submit leave request:", error);
      toast.error("Failed to submit leave request");
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (id: string, status: LeaveStatus, remarks?: string) => {
    try {
      await leaveService.updateStatus(id, status, remarks);
      toast.success(`Leave request ${status}`);
      loadLeaveRequests();
    } catch (error) {
      console.error("Failed to update leave status:", error);
      toast.error("Failed to update leave status");
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Are you sure you want to cancel this leave request?")) return;
    try {
      await leaveService.delete(id);
      toast.success("Leave request cancelled");
      loadLeaveRequests();
    } catch (error) {
      console.error("Failed to delete leave request:", error);
      toast.error("Failed to cancel leave request");
    }
  };

  const getStatusColor = (status: LeaveStatus) => STATUS_COLORS[status] || "zinc";

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString([], {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric"
    });
  };

  const getDaysCount = (start: string, end: string) => {
    const startDate = new Date(start);
    const endDate = new Date(end);
    const diffTime = Math.abs(endDate.getTime() - startDate.getTime());
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
  };

  if (authLoading) {
    return (
      <PageShell persona="employee" title={pageTitle}>
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-emerald-500 border-t-transparent" />
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell persona="employee" title={pageTitle} subtitle="Submit and track your leave requests">
      <div className="space-y-6">
        {/* Leave Balance Cards */}
        <div className="grid gap-4 sm:grid-cols-3">
          {[
            { type: "vacation", label: "Vacation Leave", color: "emerald", icon: "fa-umbrella-beach" },
            { type: "sick", label: "Sick Leave", color: "blue", icon: "fa-notes-medical" },
            { type: "personal", label: "Personal Leave", color: "amber", icon: "fa-user" },
          ].map(({ type, label, color, icon }) => (
            <Card key={type} className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs text-zinc-500 uppercase tracking-wider">{label}</div>
                  <div className="mt-1 text-3xl font-bold text-zinc-900">
                    {leaveBalances[type] || 0} days
                  </div>
                </div>
                <div className={`p-3 rounded-xl bg-${color}-100`}>
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={getIconPath(icon)} />
                  </svg>
                </div>
              </div>
            </Card>
          ))}
        </div>

        {/* New Leave Request Form */}
        <Card className="p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-zinc-900">New Leave Request</h2>
            <Button
              variant={showForm ? "secondary" : "primary"}
              onClick={() => setShowForm(!showForm)}
              className="w-full sm:w-auto"
            >
              {showForm ? "Cancel" : "Request Leave"}
            </Button>
          </div>

          {showForm && (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label>Leave Type</Label>
                <Select
                  className="w-full"
                  value={formData.leave_type}
                  onChange={(e) => setFormData({ ...formData, leave_type: e.target.value as LeaveType })}
                >
                  {LEAVE_TYPES.map((type) => (
                    <option key={type.value} value={type.value}>
                      {type.label}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label>Start Date</Label>
                  <Input
                    type="date"
                    value={formData.start_date}
                    onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                    required
                    min={new Date().toISOString().split("T")[0]}
                  />
                </div>
                <div>
                  <Label>End Date</Label>
                  <Input
                    type="date"
                    value={formData.end_date}
                    onChange={(e) => setFormData({ ...formData, end_date: e.target.value })}
                    required
                    min={formData.start_date || new Date().toISOString().split("T")[0]}
                  />
                </div>
              </div>

              <div>
                <Label>Reason</Label>
                <Textarea
                  className="min-h-28 w-full rounded-xl border border-zinc-200 p-3 text-sm"
                  value={formData.reason}
                  onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                  placeholder="Enter reason for leave..."
                  required
                />
              </div>

              <Button type="submit" className="w-full bg-zinc-900 text-white" disabled={submitting}>
                {submitting ? "Submitting..." : "Submit Request"}
              </Button>
            </form>
          )}
        </Card>

        {/* Leave Requests List */}
        <Card className="p-6">
          <h2 className="mb-5 font-bold text-xl text-zinc-900">Your Leave Requests</h2>

          {isLoading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="animate-pulse flex items-center justify-between border-t border-zinc-100 py-4 first:border-0">
                  <div className="h-4 w-48 bg-zinc-200 rounded" />
                  <div className="h-6 w-24 bg-zinc-200 rounded" />
                </div>
              ))}
            </div>
          ) : leaveRequests.length === 0 ? (
            <div className="text-center py-12">
              <svg className="mx-auto h-12 w-12 text-zinc-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              <p className="mt-4 text-zinc-500">No leave requests yet. Click "Request Leave" to create one.</p>
            </div>
          ) : (
            <div className="space-y-0">
              {leaveRequests.map((request) => (
                <div
                  key={request.id}
                  className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-t border-zinc-100 py-4 first:border-0"
                >
                  <div className="mb-3 sm:mb-0">
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-semibold text-zinc-900 capitalize">{request.leave_type}</span>
                      <Badge tone={getStatusColor(request.status)}>{request.status}</Badge>
                    </div>
                    <div className="mt-1 flex items-center gap-4 text-sm text-zinc-500">
                      <span className="flex items-center gap-1">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                        {formatDate(request.start_date)} - {formatDate(request.end_date)}
                      </span>
                      <span className="flex items-center gap-1">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        {getDaysCount(request.start_date, request.end_date)} day(s)
                      </span>
                    </div>
                    {request.reason && (
                      <div className="mt-2 text-sm text-zinc-600">
                        <span className="font-medium">Reason: </span>{request.reason}
                      </div>
                    )}
                    {request.remarks && canManageLeave && (
                      <div className="mt-2 text-sm text-zinc-600 bg-amber-50 p-2 rounded">
                        <span className="font-medium">Remarks: </span>{request.remarks}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    {canManageLeave && request.status === "pending" && (
                      <>
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => handleStatusChange(request.id, "approved")}
                          className="text-emerald-700 border-emerald-300 hover:bg-emerald-50"
                        >
                          Approve
                        </Button>
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => {
                            const remarks = prompt("Enter rejection reason:");
                            if (remarks) handleStatusChange(request.id, "rejected", remarks);
                          }}
                          className="text-rose-700 border-rose-300 hover:bg-rose-50"
                        >
                          Reject
                        </Button>
                      </>
                    )}
                    {request.status === "pending" && !canManageLeave && (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-rose-600 hover:bg-rose-50"
                        onClick={() => handleDelete(request.id)}
                      >
                        Cancel
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </PageShell>
  );
}

// Helper to get icon path
function getIconPath(icon: string): string {
  const paths: Record<string, string> = {
    "fa-umbrella-beach": "M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z",
    "fa-notes-medical": "M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z",
    "fa-user": "M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z",
  };
  return paths[icon] || "M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z";
}