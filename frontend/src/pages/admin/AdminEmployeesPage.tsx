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
import dtrService from "../../services/dtr.service";
import projectService from "../../services/project.service";
import type { Employee, EmployeeFormData, Role } from "../../types/employee.types";
import type { Project } from "../../types/project.types";
import { employeeFormSchema, workerFormSchema, passwordSchema, fieldErrors } from "../../utils/employee.schema";

const WORKER_ROLE_NAME = "Worker";
const emptyForm = (): EmployeeFormData => ({
  employee_id: "",
  full_name: "",
  email: "",
  password: "TempPass123!",
  phone: "",
  department: "",
  position: "",
  site: "",
  role_id: "",
  project_id: "",
  assigned_safety_officer_ids: [] as string[],
  employment_type: "Regular",
  status: "active",
  date_hired: new Date().toISOString().split("T")[0],
});

export default function AdminEmployeesPage() {
  const [q, setQ] = useState("");
  const [dept, setDept] = useState("All");
  const [kindFilter, setKindFilter] = useState<"All" | "Employees" | "Workers">("All");
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [safetyOfficers, setSafetyOfficers] = useState<Employee[]>([]);
  const [siteNames, setSiteNames] = useState<string[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [modal, setModal] = useState<"add" | { mode: "view"; employee: Employee } | { mode: "edit"; employee: Employee } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [formData, setFormData] = useState<EmployeeFormData>(emptyForm());
  const [submitting, setSubmitting] = useState(false);
  const [fieldErrs, setFieldErrs] = useState<Record<string, string>>({});

  // Worker mode flips the add-modal: no email/password, officer + site instead
  const selectedRole = roles.find((r) => r.id === formData.role_id);
  const isWorkerMode = modal === "add" && selectedRole?.name === WORKER_ROLE_NAME;

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        const [employeesData, rolesData, sitesData, projectsData] = await Promise.all([
          employeeService.getAll(),
          employeeService.getRoles(),
          dtrService.getSitesForCurrentUser().catch(() => ({ sites: [] })),
          projectService.getAll().catch(() => []),
        ]);
        setEmployees(employeesData);
        setRoles(rolesData);
        setSiteNames(sitesData.sites.map((s) => s.name));
        setProjects(projectsData.filter((p) => p.status !== "completed" && p.status !== "cancelled"));
      } catch (err: any) {
        setError(err.message || "Failed to load employees");
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  // Officers list for the worker form (recomputed when employees change)
  useEffect(() => {
    setSafetyOfficers(employees.filter((e) => e.role?.name === "Safety Officer"));
  }, [employees]);

  // Fetch the next auto-assigned ID whenever the modal opens in add mode
  // or the role flips between Worker and Employee
  useEffect(() => {
    if (modal !== "add") return;
    const prefix = selectedRole?.name === WORKER_ROLE_NAME ? "WRK" : "EMP";
    let cancelled = false;
    employeeService
      .getNextId(prefix)
      .then((nextId) => {
        if (cancelled) return;
        setFormData((prev) => (prev.employee_id === nextId ? prev : { ...prev, employee_id: nextId }));
      })
      .catch(() => {
        // Leave the field empty — the server still assigns an ID on create
      });
    return () => {
      cancelled = true;
    };
  }, [modal, selectedRole?.name]);

  const filtered = useMemo(
    () =>
      employees.filter((e) => {
        const isWorker = e.role?.name === WORKER_ROLE_NAME;
        if (kindFilter === "Employees" && isWorker) return false;
        if (kindFilter === "Workers" && !isWorker) return false;
        return (
          (dept === "All" || e.department === dept) &&
          `${e.full_name} ${e.employee_id} ${e.email}`
            .toLowerCase()
            .includes(q.toLowerCase())
        );
      }),
    [employees, q, dept, kindFilter],
  );

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    // Clear the field's error as soon as the user edits it again
    setFieldErrs((prev) => {
      if (!prev[name]) return prev;
      const next = { ...prev };
      delete next[name];
      return next;
    });
  };

  // Reset form data when modal changes
  useEffect(() => {
    if (modal === "add") {
      setFormData(emptyForm());
    } else if (modal && typeof modal === "object" && "mode" in modal && modal.mode === "edit") {
      // Populate form data for edit mode
      const emp = modal.employee;
      setFormData({
        employee_id: emp.employee_id || "",
        full_name: emp.full_name || "",
        email: emp.email || "",
        password: "", // Don't pre-fill password for security
        phone: emp.phone || "",
        department: emp.department || "",
        position: emp.position || "",
        site: emp.site || "",
        role_id: emp.role_id || "",
        project_id: emp.project_id || "",
        assigned_safety_officer_ids:
          emp.assigned_safety_officers?.map((o) => o.id) ??
          (emp.assigned_safety_officer_id ? [emp.assigned_safety_officer_id] : []),
        employment_type: emp.employment_type || "Regular",
        status: emp.status || "active",
        date_hired: emp.date_hired ? new Date(emp.date_hired).toISOString().split("T")[0] : new Date().toISOString().split("T")[0],
      });
    } else if (modal && typeof modal === "object" && "mode" in modal && modal.mode === "view") {
      // Don't populate form for view mode
    } else if (modal === null) {
      setFormData(emptyForm());
    }
  }, [modal]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    const isEdit = modal !== null && typeof modal === "object" && "mode" in modal && modal.mode === "edit";

    // Workers must have at least one safety officer (they never sign in —
    // their assigned officers record their DTR)
    if (isWorkerMode && formData.assigned_safety_officer_ids.length === 0) {
      setError("Select at least one safety officer responsible for this worker");
      setFieldErrs({ assigned_safety_officer_ids: "Select at least one safety officer" });
      return;
    }

    // Zod validation (name capitalization, no digits, no ALL CAPS, phone, email, …)
    const schema = isWorkerMode ? workerFormSchema : employeeFormSchema;
    const parsed = schema.safeParse({ ...formData, password: formData.password });
    if (!parsed.success) {
      const errs = fieldErrors(parsed.error);
      setFieldErrs(errs);
      setError(Object.values(errs)[0]);
      return;
    }
    // Password isn't in employeeFormSchema (edit mode allows empty) — validate separately.
    // Workers never get a password, so skip this entirely in worker mode.
    if (!isWorkerMode) {
      const pw = passwordSchema.safeParse(formData.password);
      if (!pw.success && (!isEdit || (formData.password ?? "").trim() !== "")) {
        const errs = fieldErrors(pw.error);
        setFieldErrs((prev) => ({ ...prev, password: errs._ || "Invalid password" }));
        setError(errs._ || "Invalid password");
        return;
      }
    }
    setFieldErrs({});

    setSubmitting(true);
    try {
      const submitData: EmployeeFormData = { ...formData };
      // Empty string is not a valid UUID — send null so the FK stores NULL
      if (!submitData.project_id) submitData.project_id = null;
      if (isWorkerMode) {
        // Workers have no credentials — server synthesizes email + password
        delete submitData.password;
        submitData.email = "";
      } else if (isEdit && !submitData.password?.trim()) {
        // In edit mode, don't send empty password (leave it to keep current password)
        delete submitData.password;
      }
      // Non-workers never carry officer assignments — clear it so the server leaves
      // the join table untouched (backend checks for undefined to skip updates)
      if (!isWorkerMode) {
        submitData.assigned_safety_officer_ids = [];
        submitData.assigned_safety_officer_id = null;
      }

      if (modal === "add") {
        await employeeService.create(submitData);
      } else if (modal !== null && typeof modal === "object" && "mode" in modal && modal.mode === "edit") {
        await employeeService.update(modal.employee.id, submitData);
      }
      const newEmployees = await employeeService.getAll();
      setEmployees(newEmployees);
      setModal(null);
      setFormData(emptyForm());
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
      <PageShell>
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-zinc-900" />
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell>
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
        <Select value={kindFilter} onChange={(e) => setKindFilter(e.target.value as any)}>
          <option value="All">All</option>
          <option value="Employees">Employees</option>
          <option value="Workers">Workers</option>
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
                      <div className="flex items-center gap-2">
                        <span className="font-semibold">{e.full_name}</span>
                        {e.role?.name === "Worker" && <Badge tone="blue">Worker</Badge>}
                      </div>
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
                {/* Role is first - allows selecting Worker to see worker-specific fields */}
                <div className="col-span-2">
                  <Label>Role *</Label>
                  <Select
                    name="role_id"
                    value={formData.role_id}
                    onChange={handleInputChange}
                    className="w-full"
                    error={fieldErrs.role_id}
                    required
                  >
                    <option value="">Select role</option>
                    {roles.map((role) => (
                      <option key={role.id} value={role.id}>
                        {role.name}
                      </option>
                    ))}
                  </Select>
                </div>

                {/* Worker mode: show worker-specific badge and fields */}
                {isWorkerMode ? (
                  <>
                    <div className="col-span-2 p-3 bg-blue-50 rounded-lg border border-blue-200">
                      <div className="flex items-center gap-2 text-blue-800">
                        <Badge tone="blue">Worker Mode</Badge>
                        <span className="text-sm">Workers don't sign in — DTR is recorded by their assigned safety officer</span>
                      </div>
                    </div>
                    <div className="col-span-2">
                      <Label>Full name *</Label>
                      <Input
                        name="full_name"
                        value={formData.full_name}
                        onChange={handleInputChange}
                        required
                        placeholder="Worker Name"
                        error={fieldErrs.full_name}
                      />
                    </div>
                    <div>
                      <Label>Employee ID (auto-assigned)</Label>
                      <Input
                        name="employee_id"
                        value={formData.employee_id}
                        onChange={handleInputChange}
                        readOnly
                        className="bg-zinc-50"
                        placeholder="WRK-000001"
                        error={fieldErrs.employee_id}
                      />
                    </div>
                    <div className="hidden">
                      <Label>Email</Label>
                      <Input
                        name="email"
                        type="email"
                        value={formData.email}
                        onChange={handleInputChange}
                        placeholder="worker@company.com"
                        error={fieldErrs.email}
                      />
                    </div>
                    <div className="hidden">
                      <Label>Password</Label>
                      <Input
                        name="password"
                        type="password"
                        value={formData.password}
                        onChange={handleInputChange}
                        placeholder="••••••••"
                        error={fieldErrs.password}
                      />
                    </div>
                    <div>
                      <Label>Phone</Label>
                      <Input
                        name="phone"
                        value={formData.phone}
                        onChange={handleInputChange}
                        placeholder="+63 917 123 4567"
                        error={fieldErrs.phone}
                      />
                    </div>
                    <div>
                      <Label>Safety Officer(s) *</Label>
                      {safetyOfficers.length === 0 ? (
                        <p className="text-xs text-zinc-500 rounded-lg border border-dashed border-zinc-300 p-3">
                          No safety officers found — create one first.
                        </p>
                      ) : (
                        <div
                          className={`max-h-40 overflow-y-auto rounded-xl border bg-white ${
                            fieldErrs.assigned_safety_officer_ids ? "border-rose-400" : "border-zinc-200"
                          }`}
                        >
                          {safetyOfficers.map((officer) => {
                            const checked = formData.assigned_safety_officer_ids.includes(officer.id);
                            return (
                              <label
                                key={officer.id}
                                className={`flex cursor-pointer items-center gap-2.5 px-3.5 py-2 text-sm transition hover:bg-zinc-50 ${
                                  checked ? "bg-zinc-50" : ""
                                }`}
                              >
                                <input
                                  type="checkbox"
                                  className="h-4 w-4 rounded border-zinc-300 text-zinc-900 focus:ring-zinc-400"
                                  checked={checked}
                                  onChange={() =>
                                    setFormData((prev) => ({
                                      ...prev,
                                      assigned_safety_officer_ids: checked
                                        ? prev.assigned_safety_officer_ids.filter((id) => id !== officer.id)
                                        : [...prev.assigned_safety_officer_ids, officer.id],
                                    }))
                                  }
                                />
                                <span className="font-medium">{officer.full_name}</span>
                                <span className="text-xs text-zinc-400">{officer.employee_id}</span>
                              </label>
                            );
                          })}
                        </div>
                      )}
                      {fieldErrs.assigned_safety_officer_ids && (
                        <p className="mt-1 text-[11px] font-medium text-rose-600">
                          {fieldErrs.assigned_safety_officer_ids}
                        </p>
                      )}
                    </div>
                    <div>
                      <Label>Site / Location</Label>
                      <Select
                        name="site"
                        value={formData.site}
                        onChange={handleInputChange}
                        className="w-full"
                        error={fieldErrs.site}
                      >
                        <option value="">Select site</option>
                        {siteNames.map((site) => (
                          <option key={site} value={site}>
                            {site}
                          </option>
                        ))}
                      </Select>
                    </div>
                    <div>
                      <Label>Project</Label>
                      <Select
                        name="project_id"
                        value={formData.project_id || ""}
                        onChange={handleInputChange}
                        className="w-full"
                        error={fieldErrs.project_id}
                      >
                        <option value="">No project</option>
                        {projects.map((project) => (
                          <option key={project.id} value={project.id}>
                            {project.name}
                          </option>
                        ))}
                      </Select>
                    </div>
                    <div>
                      <Label>Worker Type / Skills</Label>
                      <Input
                        name="position"
                        value={formData.position}
                        onChange={handleInputChange}
                        placeholder="Construction / Electrical / Logistics"
                      />
                    </div>
                  </>
                ) : (
                  // Regular employee form
                  <>
                    <div className="col-span-2">
                      <Label>Full name</Label>
                      <Input
                        name="full_name"
                        value={formData.full_name}
                        onChange={handleInputChange}
                        required
                        placeholder="Juan Dela Cruz"
                        error={fieldErrs.full_name}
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
                        error={fieldErrs.employee_id}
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
                        error={fieldErrs.email}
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
                        error={fieldErrs.password}
                      />
                    </div>
                    <div>
                      <Label>Phone</Label>
                      <Input
                        name="phone"
                        value={formData.phone}
                        onChange={handleInputChange}
                        placeholder="+63 917 123 4567"
                        error={fieldErrs.phone}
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
                  </>
                )}

                {/* Always show these for both worker and employee modes */}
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
                  const isWorkerView = emp.role?.name === "Worker";
                  return (
                    <div>
                      <div className="rounded-2xl bg-zinc-50 p-5">
                        <div className="text-xl font-bold">{emp.full_name}</div>
                        <div className="text-sm text-zinc-500">
                          {emp.employee_id} · {emp.department || "No department"} · {emp.role?.name || "No role"}
                        </div>
                        {isWorkerView && (emp.assigned_safety_officers?.length || 0) > 0 && (
                          <div className="mt-2 inline-flex items-center gap-2 rounded-full bg-blue-100 px-3 py-1 text-xs font-medium text-blue-800">
                            <Badge tone="blue">
                              Assigned to {emp.assigned_safety_officers!.length} Safety Officer
                              {emp.assigned_safety_officers!.length === 1 ? "" : "s"}
                            </Badge>
                          </div>
                        )}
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
                          {emp.position || isWorkerView ? emp.site || "-" : "-"}
                        </div>
                        <div>
                          <Label>Role</Label>
                          {emp.role?.name || "Not assigned"}
                        </div>
                        {isWorkerView && (
                          <>
                            <div>
                              <Label>Safety Officer(s)</Label>
                              {(emp.assigned_safety_officers?.length ?? 0) > 0 ? (
                                <div className="flex flex-col gap-1">
                                  {emp.assigned_safety_officers!.map((o) => (
                                    <span key={o.id} className="font-medium">
                                      {o.full_name}
                                      {o.employee_id ? <span className="text-xs text-zinc-400"> · {o.employee_id}</span> : null}
                                    </span>
                                  ))}
                                </div>
                              ) : (
                                "-"
                              )}
                            </div>
                            <div>
                              <Label>Site / Location</Label>
                              {emp.site || "-"}
                            </div>
                            <div>
                              <Label>Project</Label>
                              {emp.project?.name || emp.project_id || "-"}
                            </div>
                          </>
                        )}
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
