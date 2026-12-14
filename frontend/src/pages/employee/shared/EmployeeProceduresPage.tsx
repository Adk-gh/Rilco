import { useEffect, useState } from "react";
import { useAuth } from "../../../hooks/useAuth";
import  PageShell  from "../../../components/common/PageShell";
import { Badge, Button, Card, Icon, Input, Select } from "../../../components/common/ui";
import { toast } from "react-toastify";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

interface Procedure {
  id: string;
  title: string;
  category: string;
  version: string;
  last_updated: string;
  status: "draft" | "published" | "under_review";
  content?: string;
  file_url?: string;
}

interface EmployeeProceduresPageProps {
  /** Role-specific title */
  pageTitle?: string;
  /** Subtitle for the page */
  subtitle?: string;
  /** Whether the user can create/edit/delete procedures (admin/safety officer) */
  canManageProcedures?: boolean;
  /** Whether to show category filter */
  showCategoryFilter?: boolean;
}

/* -------------------------------------------------------------------------- */
/* EmployeeProceduresPage - Shared component for procedures                   */
/* -------------------------------------------------------------------------- */

const PROCEDURE_CATEGORIES = [
  "All",
  "General Safety",
  "High Risk",
  "Personal Protection",
  "Emergency",
  "Hazardous Materials",
  "Transportation",
  "Human Resources",
  "Logistics",
  "Operations",
];

const STATUS_CONFIG: Record<Procedure["status"], { tone: Badge["tone"]; label: string }> = {
  draft: { tone: "zinc", label: "Draft" },
  published: { tone: "emerald", label: "Published" },
  under_review: { tone: "amber", label: "Under Review" },
};

const CATEGORY_TONES: Record<string, Badge["tone"]> = {
  "High Risk": "rose",
  "Emergency": "orange",
  "General Safety": "blue",
  "Personal Protection": "blue",
  "Hazardous Materials": "amber",
  "Transportation": "blue",
  "Human Resources": "emerald",
  "Logistics": "blue",
  "Operations": "zinc",
};

export default function EmployeeProceduresPage({
  pageTitle = "Company Procedures",
  subtitle = "Access current policies and operating procedures",
  canManageProcedures = false,
  showCategoryFilter = true,
}: EmployeeProceduresPageProps) {
  const { user, loading: authLoading } = useAuth();
  const [procedures, setProcedures] = useState<Procedure[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingProcedure, setEditingProcedure] = useState<Procedure | null>(null);
  const [formData, setFormData] = useState<Partial<Procedure>>({
    title: "",
    category: "General Safety",
    version: "v1.0",
    status: "draft",
    content: "",
  });

  // Load procedures on mount
  useEffect(() => {
    if (!authLoading) {
      loadProcedures();
    }
  }, [authLoading]);

  const loadProcedures = async () => {
    try {
      setIsLoading(true);
      // In a real app, this would fetch from an API
      // const data = await procedureService.getAll();
      // For now, use mock data based on role
      const mockProcedures = getMockProcedures();
      setProcedures(mockProcedures);
    } catch (error) {
      console.error("Failed to load procedures:", error);
      toast.error("Failed to load procedures");
    } finally {
      setIsLoading(false);
    }
  };

  const getMockProcedures = (): Procedure[] => {
    // Different mock data based on user role
    const role = user?.user_metadata?.role || "Office Staff";

    if (role === "Safety Officer" || canManageProcedures) {
      return [
        {
          id: "1",
          title: "Site Safety Protocol - General",
          category: "General Safety",
          version: "v2.1",
          last_updated: "Nov 15, 2026",
          status: "published",
        },
        {
          id: "2",
          title: "Working at Heights Procedure",
          category: "High Risk",
          version: "v1.3",
          last_updated: "Oct 28, 2026",
          status: "published",
        },
        {
          id: "3",
          title: "Confined Space Entry Protocol",
          category: "High Risk",
          version: "v1.0",
          last_updated: "Dec 1, 2026",
          status: "draft",
        },
        {
          id: "4",
          title: "PPE Requirements by Task",
          category: "Personal Protection",
          version: "v3.0",
          last_updated: "Sep 20, 2026",
          status: "published",
        },
        {
          id: "5",
          title: "Emergency Response Plan",
          category: "Emergency",
          version: "v1.5",
          last_updated: "Aug 10, 2026",
          status: "under_review",
        },
        {
          id: "6",
          title: "Hot Work Permit Procedure",
          category: "High Risk",
          version: "v2.0",
          last_updated: "Jul 5, 2026",
          status: "published",
        },
        {
          id: "7",
          title: "Chemical Handling & Storage",
          category: "Hazardous Materials",
          version: "v1.2",
          last_updated: "Dec 5, 2026",
          status: "draft",
        },
        {
          id: "8",
          title: "Vehicle Safety & Traffic Management",
          category: "Transportation",
          version: "v1.1",
          last_updated: "Nov 2, 2026",
          status: "published",
        },
      ];
    }

    // Default for office/warehouse staff
    return [
      {
        id: "1",
        title: "Attendance and Timekeeping Policy",
        category: "Human Resources",
        version: "v1.0",
        last_updated: "Aug 12, 2026",
        status: "published",
      },
      {
        id: "2",
        title: "Site Safety Protocol",
        category: "General Safety",
        version: "v2.1",
        last_updated: "Aug 2, 2026",
        status: "published",
      },
      {
        id: "3",
        title: "Vehicle Dispatch Procedure",
        category: "Logistics",
        version: "v1.5",
        last_updated: "Jul 20, 2026",
        status: "published",
      },
    ];
  };

  const filteredProcedures = procedures.filter((proc) => {
    const matchesSearch = proc.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      proc.category.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === "All" || proc.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const handleCreate = async () => {
    if (!formData.title.trim()) {
      toast.error("Please enter a procedure title");
      return;
    }

    try {
      // await procedureService.create(formData);
      await new Promise((resolve) => setTimeout(resolve, 500));

      const newProcedure: Procedure = {
        id: Date.now().toString(),
        title: formData.title,
        category: formData.category,
        version: formData.version,
        last_updated: new Date().toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" }),
        status: formData.status,
        content: formData.content,
      };

      setProcedures((prev) => [newProcedure, ...prev]);
      toast.success("Procedure created successfully");
      setShowCreateModal(false);
      setFormData({ title: "", category: "General Safety", version: "v1.0", status: "draft", content: "" });
    } catch (error) {
      console.error("Failed to create procedure:", error);
      toast.error("Failed to create procedure");
    }
  };

  const handleUpdate = async () => {
    if (!editingProcedure || !formData.title.trim()) {
      toast.error("Please enter a procedure title");
      return;
    }

    try {
      // await procedureService.update(editingProcedure.id, formData);
      await new Promise((resolve) => setTimeout(resolve, 500));

      setProcedures((prev) =>
        prev.map((p) =>
          p.id === editingProcedure.id ? { ...p, ...formData } : p
        )
      );

      toast.success("Procedure updated successfully");
      setEditingProcedure(null);
      setFormData({ title: "", category: "General Safety", version: "v1.0", status: "draft", content: "" });
    } catch (error) {
      console.error("Failed to update procedure:", error);
      toast.error("Failed to update procedure");
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this procedure?")) return;

    try {
      // await procedureService.delete(id);
      await new Promise((resolve) => setTimeout(resolve, 500));

      setProcedures((prev) => prev.filter((p) => p.id !== id));
      toast.success("Procedure deleted");
    } catch (error) {
      console.error("Failed to delete procedure:", error);
      toast.error("Failed to delete procedure");
    }
  };

  const handleEdit = (proc: Procedure) => {
    setEditingProcedure(proc);
    setFormData({
      title: proc.title,
      category: proc.category,
      version: proc.version,
      status: proc.status,
      content: proc.content,
    });
  };

  const handleView = (proc: Procedure) => {
    // In a real app, this would open a modal or navigate to a detail page
    alert(`Viewing: ${proc.title}\n\nCategory: ${proc.category}\nVersion: ${proc.version}\nStatus: ${proc.status}\nLast Updated: ${proc.last_updated}`);
  };

  const resetForm = () => {
    setEditingProcedure(null);
    setFormData({ title: "", category: "General Safety", version: "v1.0", status: "draft", content: "" });
  };

  if (authLoading) {
    return (
      <PageShell persona="employee" title={pageTitle} subtitle={subtitle}>
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-emerald-500 border-t-transparent" />
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell persona="employee" title={pageTitle} subtitle={subtitle}>
      <div className="space-y-6">
        {/* Search and Filter Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <Input
            className="w-full sm:w-72"
            placeholder="Search procedures..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />

          {showCategoryFilter && (
            <Select
              className="w-full sm:w-48"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
            >
              {PROCEDURE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </Select>
          )}

          {canManageProcedures && (
            <Button
              className="bg-zinc-900 text-white"
              onClick={() => { resetForm(); setShowCreateModal(true); }}
            >
              <Icon name="fa-plus" className="mr-2" />
              New Procedure
            </Button>
          )}
        </div>

        {/* Procedures Table */}
        <Card className="overflow-hidden">
          {isLoading ? (
            <div className="p-6">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="animate-pulse border-t border-zinc-100 py-4 first:border-0">
                  <div className="flex items-center gap-4">
                    <div className="h-5 w-48 bg-zinc-200 rounded" />
                    <div className="h-5 w-24 bg-zinc-200 rounded" />
                    <div className="h-5 w-16 bg-zinc-200 rounded" />
                    <div className="h-5 w-24 bg-zinc-200 rounded" />
                  </div>
                </div>
              ))}
            </div>
          ) : filteredProcedures.length === 0 ? (
            <div className="p-12 text-center">
              <svg className="mx-auto h-12 w-12 text-zinc-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              <p className="mt-4 text-zinc-500">No procedures found matching your criteria.</p>
            </div>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="bg-zinc-900 text-[10px] uppercase tracking-widest text-white">
                <tr>
                  <th className="px-5 py-4">Document</th>
                  <th>Category</th>
                  {canManageProcedures && <th>Version</th>}
                  <th>Last Updated</th>
                  <th>Status</th>
                  <th className="pr-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredProcedures.map((proc) => (
                  <tr key={proc.id} className="border-t border-zinc-100 hover:bg-zinc-50">
                    <td className="px-5 py-4">
                      <Icon name="fa-file-pdf" className="mr-3 text-rose-500" />
                      <span className="font-semibold text-zinc-900">{proc.title}</span>
                    </td>
                    <td>
                      <Badge tone={CATEGORY_TONES[proc.category] || "blue"}>
                        {proc.category}
                      </Badge>
                    </td>
                    {canManageProcedures && (
                      <td className="mono text-sm text-zinc-600">{proc.version}</td>
                    )}
                    <td className="text-zinc-600">{proc.last_updated}</td>
                    <td>
                      <Badge tone={STATUS_CONFIG[proc.status].tone}>
                        {STATUS_CONFIG[proc.status].label}
                      </Badge>
                    </td>
                    <td className="pr-5 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleView(proc)}
                          title="View"
                        >
                          <Icon name="fa-eye" />
                        </Button>
                        {canManageProcedures && (
                          <>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleEdit(proc)}
                              title="Edit"
                            >
                              <Icon name="fa-pen-to-square" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-rose-600 hover:bg-rose-50"
                              onClick={() => handleDelete(proc.id)}
                              title="Delete"
                            >
                              <Icon name="fa-trash" />
                            </Button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>
      </div>

      {/* Create/Edit Modal */}
      {(showCreateModal || editingProcedure) && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => { if (!editingProcedure) { setShowCreateModal(false); resetForm(); }}}
          role="dialog"
          aria-modal="true"
        >
          <Card className="w-full max-w-2xl max-h-[90vh] overflow-auto" onClick={(e) => e.stopPropagation()}>
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-zinc-900">
                  {editingProcedure ? "Edit Procedure" : "New Procedure"}
                </h2>
                <button
                  onClick={() => { setShowCreateModal(false); setEditingProcedure(null); resetForm(); }}
                  className="text-zinc-400 hover:text-zinc-600"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              <form onSubmit={(e) => { e.preventDefault(); editingProcedure ? handleUpdate() : handleCreate(); }} className="space-y-4">
                <div>
                  <Label>Title</Label>
                  <Input
                    value={formData.title || ""}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    placeholder="Enter procedure title"
                    required
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <Label>Category</Label>
                    <Select
                      value={formData.category || "General Safety"}
                      onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    >
                      {PROCEDURE_CATEGORIES.filter(c => c !== "All").map((cat) => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                    </Select>
                  </div>
                  <div>
                    <Label>Version</Label>
                    <Input
                      value={formData.version || "v1.0"}
                      onChange={(e) => setFormData({ ...formData, version: e.target.value })}
                      placeholder="v1.0"
                    />
                  </div>
                </div>

                <div>
                  <Label>Status</Label>
                  <Select
                    value={formData.status || "draft"}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value as Procedure["status"] })}
                  >
                    <option value="draft">Draft</option>
                    <option value="published">Published</option>
                    <option value="under_review">Under Review</option>
                  </Select>
                </div>

                <div>
                  <Label>Content / Description</Label>
                  <textarea
                    className="min-h-32 w-full rounded-xl border border-zinc-200 p-3 text-sm"
                    value={formData.content || ""}
                    onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                    placeholder="Enter procedure content or description..."
                  />
                </div>

                <div className="flex justify-end gap-3 pt-4 border-t border-zinc-100">
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => { setShowCreateModal(false); setEditingProcedure(null); resetForm(); }}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    className="bg-zinc-900 text-white"
                  >
                    {editingProcedure ? "Update" : "Create"}
                  </Button>
                </div>
              </form>
            </div>
          </Card>
        </div>
      )}
    </PageShell>
  );
}