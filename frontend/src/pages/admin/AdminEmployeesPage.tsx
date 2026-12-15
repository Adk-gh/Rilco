import { useEffect, useMemo, useState } from "react";
import PageShell from "../../components/common/PageShell";
import {
  Badge,
  Button,
  Card,
  Icon,
  Input,
  Label,
  Select,
} from "../../components/common/ui";
import employeeService from "../../services/employee.service";
import type { Employee, EmployeeFormData, Role } from "../../types/employee.types";

export default function AdminEmployeesPage() {
  const [q, setQ] = useState("");
  const [dept, setDept] = useState("All");
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [modal, setModal] = useState<"add" | { mode: "view"; employee: Employee } | { mode: "edit"; employee: Employee } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [formData, setFormData] = useState<EmployeeFormData>({
    employee_id: "",
    full_name: "",
    email: "",
    password: "TempPass123!",
    phone: "",
    department: "",
    position: "",
    role_id: "",
    employment_type: "Regular",
    status: "active",
    date_hired: new Date().toISOString().split("T")[0],
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        const [employeesData, rolesData] = await Promise.all([
          employeeService.getAll(),
          employeeService.getRoles(),
        ]);
        setEmployees(employeesData);
        setRoles(rolesData);
      } catch (err: any) {
        setError(err.message || "Failed to load employees");
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  const filtered = useMemo(
    () =>
      employees.filter(
        (e) =>
          (dept === "All" || e.department === dept) &&
          `${e.full_name} ${e.employee_id} ${e.email}`
            .toLowerCase()
            .includes(q.toLowerCase()),
      ),
    [employees, q, dept],
  );

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  // Reset form data when modal changes
  useEffect(() => {
    if (modal === "add") {
      // Reset to defaults for add mode
      setFormData({
        employee_id: "",
        full_name: "",
        email: "",
        password: "TempPass123!",
        phone: "",
        department: "",
        position: "",
        role_id: "",
        employment_type: "Regular",
        status: "active",
        date_hired: new Date().toISOString().split("T")[0],
      });
    } else if (modal && typeof modal === "object" && "mode" in modal && modal.mode === "edit") {
      // Populate form data for edit mode
      const emp = modal.employee;
      setFormData({
        employee_id: emp.employee_id,
        full_name: emp.full_name,
        email: emp.email,
        password: "", // Don't pre-fill password for security
        phone: emp.phone,
        department: emp.department,
        position: emp.position,
        role_id: emp.role_id,
        employment_type: emp.employment_type,
        status: emp.status,
        date_hired: emp.date_hired ? new Date(emp.date_hired).toISOString().split("T")[0] : new Date().toISOString().split("T")[0],
      });
    } else if (modal && typeof modal === "object" && "mode" in modal && modal.mode === "view") {
      // Don't populate form for view mode
    } else if (modal === null) {
      // Reset form when modal closes
      setFormData({
        employee_id: "",
        full_name: "",
        email: "",
        password: "TempPass123!",
        phone: "",
        department: "",
        position: "",
        role_id: "",
        employment_type: "Regular",
        status: "active",
        date_hired: new Date().toISOString().split("T")[0],
      });
    }
  }, [modal]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      // In edit mode, don't send empty password (leave it to keep current password)
      const submitData = { ...formData };
      if (typeof modal === "object" && "mode" in modal && modal.mode === "edit" && !submitData.password.trim()) {
        delete submitData.password;
      }

      if (modal === "add") {
        await employeeService.create(submitData);
      } else if (typeof modal === "object" && "mode" in modal && modal.mode === "edit") {
        await employeeService.update(modal.employee.id, submitData);
      }
      const newEmployees = await employeeService.getAll();
      setEmployees(newEmployees);
      setModal(null);
      setFormData({
        employee_id: "",
        full_name: "",
        email: "",
        phone: "",
        department: "",
        position: "",
        role_id: "",
        employment_type: "Regular",
        status: "active",
        date_hired: new Date().toISOString().split("T")[0],
      });
    } catch (err: any) {
      setError(err.message || "Failed to save employee");
    } finally {
      setSubmitting(false);
    }
  };

  const getStatusTone = (status: string) => {
    switch (status) {
      case "active":
        return "emerald";
      case "on_leave":
        return "amber";
      default:
        return "rose";
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case "active":
        return "Active";
      case "on_leave":
        return "On Leave";
      default:
        return "Inactive";
    }
  };

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  if (loading) {
    return (
      <PageShell title="Employees" subtitle="Manage employee records and access">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-zinc-900" />
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell title="Employees" subtitle="Manage employee records and access">
      {error && (
        <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
          {error}
        </div>
      )}
      <Card className="mb-5 flex flex-wrap items-center gap-3 p-4">
        <div className="min-w-64 flex-1">
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search employees..."
          />
        </div>
        <Select value={dept} onChange={(e) => setDept(e.target.value)}>
          <option>All</option>
          <option>Administration</option>
          <option>Operations</option>
          <option>Logistics</option>
          <option>Safety</option>
          <option>Human Resources</option>
          <option>Finance</option>
          <option>IT</option>
        </Select>
        <Button onClick={() => setModal("add")}>
          <Icon name="fa-plus" className="mr-2" />
          Add Employee
        </Button>
      </Card>
      <Card className="scrollbar-thin max-h-[600px] overflow-y-auto overflow-x-hidden">
        <table className="w-full text-left text-sm">
          <thead className="sticky top-0 z-10 bg-zinc-50 text-[10px] uppercase tracking-widest text-zinc-400 shadow-[0_1px_0_#e4e4e7]">
            <tr>
              <th className="px-5 py-3">Employee</th>
              <th>Contact</th>
              <th>Department</th>
              <th>Role</th>
              <th>Employment</th>
              <th>Status</th>
              <th className="text-right pr-5">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((e) => (
              <tr key={e.id} className="border-t border-zinc-100 cursor-pointer" onClick={() => setModal({ mode: "view", employee: e })}>
                <td className="px-5 py-4">
                  <div className="flex items-center gap-3">
                    <div className="grid h-9 w-9 place-items-center rounded-full bg-zinc-100 text-xs font-bold">
                      {getInitials(e.full_name)}
                    </div>
                    <div>
                      <div className="font-semibold">{e.full_name}</div>
                      <div className="text-xs text-zinc-400">{e.employee_id}</div>
                    </div>
                  </div>
                </td>
                <td>
                  <div>{e.email}</div>
                  <div className="text-xs text-zinc-400">{e.phone || "+63 917 555 0101"}</div>
                </td>
                <td>{e.department || "-"}</td>
                <td>{e.role?.name || "Not assigned"}</td>
                <td>
                  <Badge>{e.employment_type}</Badge>
                </td>
                <td>
                  <Badge tone={getStatusTone(e.status)}>
                    {getStatusLabel(e.status)}
                  </Badge>
                </td>
                <td className="pr-5 text-right">
                  <button
                    onClick={(evt) => { evt.stopPropagation(); setModal({ mode: "view", employee: e }); }}
                    className="mr-2 h-9 w-9 rounded-lg hover:bg-zinc-100"
                  >
                    <Icon name="fa-eye" />
                  </button>
                  <button onClick={(evt) => { evt.stopPropagation(); setModal({ mode: "edit", employee: e }); }} className="h-9 w-9 rounded-lg hover:bg-zinc-100">
                    <Icon name="fa-pen" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
      {modal && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-zinc-950/40 p-4"
          onMouseDown={() => setModal(null)}
        >
          <div
            onMouseDown={(e) => e.stopPropagation()}
            className="w-full max-w-2xl rounded-[24px] bg-white p-6 shadow-xl max-h-[90vh] overflow-y-auto"
          >
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-lg font-bold">
                {modal === "add" ? "Add Employee" : typeof modal === "object" && "mode" in modal && modal.mode === "edit" ? "Edit Employee" : "Employee Details"}
              </h2>
              <button onClick={() => setModal(null)}>
                <Icon name="fa-xmark" />
              </button>
            </div>
            {modal === "add" || (typeof modal === "object" && "mode" in modal && modal.mode === "edit") ? (
              <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <Label>Full name</Label>
                  <Input
                    name="full_name"
                    value={formData.full_name}
                    onChange={handleInputChange}
                    required
                    placeholder="Juan Dela Cruz"
                  />
                </div>
                <div>
                  <Label>Employee ID</Label>
                  <Input
                    name="employee_id"
                    value={formData.employee_id}
                    onChange={handleInputChange}
                    required
                    placeholder="EMP-001"
                  />
                </div>
                <div>
                  <Label>Email</Label>
                  <Input
                    name="email"
                    type="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    required
                    placeholder="juan@rilco.com"
                  />
                </div>
                <div>
                  <Label>Password</Label>
                  <Input
                    name="password"
                    type="password"
                    value={formData.password}
                    onChange={handleInputChange}
                    required={modal === "add"}
                    placeholder={modal === "add" ? "TempPass123!" : "Leave empty to keep current password"}
                    helpText={modal === "add" ? "Temporary password - user can change on first login" : "Leave empty to keep current password"}
                  />
                </div>
                <div>
                  <Label>Phone</Label>
                  <Input
                    name="phone"
                    value={formData.phone}
                    onChange={handleInputChange}
                    placeholder="+63 917 123 4567"
                  />
                </div>
                <div>
                  <Label>Department</Label>
                  <Select name="department" value={formData.department} onChange={handleInputChange} className="w-full">
                    <option value="">Select department</option>
                    <option value="Administration">Administration</option>
                    <option value="Operations">Operations</option>
                    <option value="Logistics">Logistics</option>
                    <option value="Safety">Safety</option>
                    <option value="Human Resources">Human Resources</option>
                    <option value="Finance">Finance</option>
                    <option value="IT">IT</option>
                  </Select>
                </div>
                <div>
                  <Label>Position</Label>
                  <Input
                    name="position"
                    value={formData.position}
                    onChange={handleInputChange}
                    placeholder="Staff / Supervisor / Manager"
                  />
                </div>
                <div>
                  <Label>Role</Label>
                  <Select name="role_id" value={formData.role_id} onChange={handleInputChange} className="w-full">
                    <option value="">Select role</option>
                    {roles.map((role) => (
                      <option key={role.id} value={role.id}>
                        {role.name}
                      </option>
                    ))}
                  </Select>
                </div>
                <div>
                  <Label>Employment Type</Label>
                  <Select name="employment_type" value={formData.employment_type} onChange={handleInputChange} className="w-full">
                    <option value="Regular">Regular</option>
                    <option value="Casual">Casual</option>
                    <option value="Contract">Contract</option>
                    <option value="Part-time">Part-time</option>
                  </Select>
                </div>
                <div>
                  <Label>Status</Label>
                  <Select name="status" value={formData.status} onChange={handleInputChange} className="w-full">
                    <option value="active">Active</option>
                    <option value="on_leave">On Leave</option>
                    <option value="inactive">Inactive</option>
                  </Select>
                </div>
                <div>
                  <Label>Date Hired</Label>
                  <Input
                    name="date_hired"
                    type="date"
                    value={formData.date_hired}
                    onChange={handleInputChange}
                  />
                </div>
                <Button type="submit" className="col-span-2 mt-2 bg-zinc-900 text-white" disabled={submitting}>
                  {submitting ? "Saving..." : "Save Employee"}
                </Button>
              </form>
            ) : (
              <div className="space-y-4">
                {(() => {
                  const emp = modal.employee;
                  return (
                    <div>
                      <div className="rounded-2xl bg-zinc-50 p-5">
                        <div className="text-xl font-bold">{emp.full_name}</div>
                        <div className="text-sm text-zinc-500">
                          {emp.employee_id} · {emp.department || "No department"} · {emp.role?.name || "No role"}
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <Label>Email</Label>
                          {emp.email}
                        </div>
                        <div>
                          <Label>Phone</Label>
                          {emp.phone || "-"}
                        </div>
                        <div>
                          <Label>Position</Label>
                          {emp.position || "-"}
                        </div>
                        <div>
                          <Label>Status</Label>
                          <Badge tone={getStatusTone(emp.status)}>
                            {getStatusLabel(emp.status)}
                          </Badge>
                        </div>
                        <div>
                          <Label>Employment Type</Label>
                          {emp.employment_type}
                        </div>
                        <div>
                          <Label>Role</Label>
                          {emp.role?.name || "Not assigned"}
                        </div>
                        <div>
                          <Label>Date Hired</Label>
                          {emp.date_hired ? new Date(emp.date_hired).toLocaleDateString() : "-"}
                        </div>
                        <div>
                          <Label>Date Left</Label>
                          {emp.date_left ? new Date(emp.date_left).toLocaleDateString() : "-"}
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}
          </div>
        </div>
      )}
    </PageShell>
  );
}
