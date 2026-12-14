import { useEffect, useState } from "react";
import { useAuth } from "../../../hooks/useAuth";
import { useHistory } from "react-router-dom";
import  PageShell  from "../../../components/common/PageShell";
import { Button, Card, Input, Label, Badge } from "../../../components/common/ui";
import { toast } from "react-toastify";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

interface EmployeeProfilePageProps {
  /** Role-specific title */
  pageTitle?: string;
  /** Whether to show safety certifications section (for Safety Officers) */
  showCertifications?: boolean;
  /** Whether to show driver-specific fields (license expiry, etc.) */
  showDriverFields?: boolean;
  /** Whether to show role badge in header */
  showRoleBadge?: boolean;
}

/* -------------------------------------------------------------------------- */
/* EmployeeProfilePage - Shared component for profile management              */
/* -------------------------------------------------------------------------- */

export default function EmployeeProfilePage({
  pageTitle = "My Profile",
  showCertifications = false,
  showDriverFields = false,
  showRoleBadge = true,
}: EmployeeProfilePageProps) {
  const { user, loading: authLoading, logout } = useAuth();
  const history = useHistory();

  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    full_name: "",
    email: "",
    phone: "",
    address: "",
    date_of_birth: "",
    employee_id: "",
    license_expiry: "",
    // Employment info
    employment_type: "Regular",
    date_hired: "",
    department: "",
    status: "Active",
  });
  const [passwordData, setPasswordData] = useState({
    new_password: "",
    confirm_password: "",
  });
  const [showPasswordForm, setShowPasswordForm] = useState(false);

  // Load user data on mount
  useEffect(() => {
    if (!authLoading && user) {
      populateFormData();
    }
  }, [authLoading, user]);

  const populateFormData = () => {
    if (!user) return;

    const metadata = user.user_metadata || {};
    setFormData({
      full_name: metadata.full_name || "",
      email: user.email || "",
      phone: metadata.phone || "",
      address: metadata.address || "",
      date_of_birth: metadata.date_of_birth || "",
      employee_id: metadata.employee_id || metadata.role_id || "",
      license_expiry: metadata.license_expiry || "",
      employment_type: metadata.employment_type || "Regular",
      date_hired: metadata.date_hired || "",
      department: metadata.department || metadata.role_name || "",
      status: metadata.status || "Active",
    });
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setPasswordData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSave = async () => {
    if (!user) return;

    // Basic validation
    if (!formData.full_name.trim() || !formData.email.trim()) {
      toast.error("Name and email are required");
      return;
    }

    try {
      setSaving(true);
      // In a real app, this would call an API to update the profile
      // await profileService.updateProfile(user.id, formData);

      // For now, just simulate saving
      await new Promise((resolve) => setTimeout(resolve, 1000));

      toast.success("Profile updated successfully");
      setIsEditing(false);
    } catch (error) {
      console.error("Failed to save profile:", error);
      toast.error("Failed to update profile");
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async () => {
    if (passwordData.new_password !== passwordData.confirm_password) {
      toast.error("Passwords do not match");
      return;
    }

    if (passwordData.new_password.length < 8) {
      toast.error("Password must be at least 8 characters");
      return;
    }

    try {
      setSaving(true);
      // In a real app, this would call an API to change password
      // await authService.changePassword(passwordData.new_password);

      await new Promise((resolve) => setTimeout(resolve, 1000));

      toast.success("Password changed successfully");
      setPasswordData({ new_password: "", confirm_password: "" });
      setShowPasswordForm(false);
    } catch (error) {
      console.error("Failed to change password:", error);
      toast.error("Failed to change password");
    } finally {
      setSaving(false);
    }
  };

  const handleSignOut = async () => {
    await logout();
    history.push("/login");
  };

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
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

  if (!user) {
    return (
      <PageShell persona="employee" title={pageTitle}>
        <div className="flex items-center justify-center h-64">
          <p className="text-zinc-500">Please log in</p>
        </div>
      </PageShell>
    );
  }

  const metadata = user.user_metadata || {};
  const role = metadata.role_name || metadata.role || "Employee";

  return (
    <PageShell
      persona="employee"
      title={pageTitle}
      subtitle={showCertifications
        ? "Manage your personal information and safety certifications"
        : showDriverFields
        ? "Account and driver information"
        : "Manage your personal information and account"}
    >
      <div className="space-y-6">
        {/* Profile Header Card */}
        <Card className="p-6">
          <div className="flex flex-col items-center text-center sm:flex-row sm:items-center sm:justify-between gap-6">
            <div className="flex items-center gap-4">
              <div className="mx-auto sm:mx-0 grid h-24 w-24 place-items-center rounded-full bg-emerald-100 text-2xl font-bold text-emerald-700">
                {getInitials(formData.full_name || metadata.full_name || user.email)}
              </div>
              <div className="text-left">
                <h2 className="text-xl font-bold text-zinc-900">
                  {formData.full_name || metadata.full_name || "Employee"}
                </h2>
                <p className="text-sm text-zinc-500">
                  {role} {formData.employee_id && `· ${formData.employee_id}`}
                </p>
                {showRoleBadge && formData.employee_id && (
                  <Badge tone="blue" className="mt-2">{formData.employee_id}</Badge>
                )}
              </div>
            </div>

            <div className="flex items-center gap-3">
              {isEditing ? (
                <>
                  <Button variant="secondary" onClick={() => { setIsEditing(false); populateFormData(); }}>
                    Cancel
                  </Button>
                  <Button onClick={handleSave} disabled={saving} className="bg-zinc-900 text-white">
                    {saving ? "Saving..." : "Save"}
                  </Button>
                </>
              ) : (
                <Button onClick={() => setIsEditing(true)} className="bg-zinc-900 text-white">
                  Edit Profile
                </Button>
              )}
            </div>
          </div>

          {/* Employment Info */}
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl bg-zinc-50 p-4 text-left text-sm">
              <Label className="block text-xs text-zinc-500 mb-1">Employment</Label>
              <div className="font-medium text-zinc-900">{isEditing ? (
                <Select name="employment_type" value={formData.employment_type} onChange={handleInputChange} className="w-full">
                  <option value="Regular">Regular</option>
                  <option value="Probationary">Probationary</option>
                  <option value="Contractual">Contractual</option>
                </Select>
              ) : formData.employment_type}</div>
            </div>
            <div className="rounded-2xl bg-zinc-50 p-4 text-left text-sm">
              <Label className="block text-xs text-zinc-500 mb-1">Date Hired</Label>
              <div className="font-medium text-zinc-900">{isEditing ? (
                <Input name="date_hired" type="date" value={formData.date_hired} onChange={handleInputChange} className="w-full" />
              ) : formData.date_hired || "Not set"}</div>
            </div>
            <div className="rounded-2xl bg-zinc-50 p-4 text-left text-sm">
              <Label className="block text-xs text-zinc-500 mb-1">Department</Label>
              <div className="font-medium text-zinc-900">{isEditing ? (
                <Input name="department" value={formData.department} onChange={handleInputChange} className="w-full" />
              ) : formData.department || role}</div>
            </div>
            <div className="rounded-2xl bg-zinc-50 p-4 text-left text-sm">
              <Label className="block text-xs text-zinc-500 mb-1">Status</Label>
              <Badge tone={formData.status === "Active" ? "emerald" : "zinc"}>
                {formData.status}
              </Badge>
            </div>
          </div>
        </Card>

        {/* Contact Information */}
        <Card className="p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-lg font-bold text-zinc-900">Contact Information</h2>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <Label>Full Name</Label>
              {isEditing ? (
                <Input name="full_name" value={formData.full_name} onChange={handleInputChange} required />
              ) : (
                <div className="text-zinc-900">{formData.full_name || metadata.full_name || "Not set"}</div>
              )}
            </div>
            <div>
              <Label>Employee ID</Label>
              {isEditing ? (
                <Input name="employee_id" value={formData.employee_id} onChange={handleInputChange} />
              ) : (
                <div className="text-zinc-900">{formData.employee_id || "Not set"}</div>
              )}
            </div>
            <div>
              <Label>Email</Label>
              {isEditing ? (
                <Input name="email" type="email" value={formData.email} onChange={handleInputChange} required />
              ) : (
                <div className="text-zinc-900">{formData.email || user.email}</div>
              )}
            </div>
            <div>
              <Label>Phone</Label>
              {isEditing ? (
                <Input name="phone" type="tel" value={formData.phone} onChange={handleInputChange} placeholder="+63 9XX XXX XXXX" />
              ) : (
                <div className="text-zinc-900">{formData.phone || "Not set"}</div>
              )}
            </div>
            <div className="md:col-span-2">
              <Label>Address</Label>
              {isEditing ? (
                <Input name="address" value={formData.address} onChange={handleInputChange} placeholder="Street, City, Province" />
              ) : (
                <div className="text-zinc-900">{formData.address || "Not set"}</div>
              )}
            </div>
            <div>
              <Label>Date of Birth</Label>
              {isEditing ? (
                <Input name="date_of_birth" type="date" value={formData.date_of_birth} onChange={handleInputChange} />
              ) : (
                <div className="text-zinc-900">{formData.date_of_birth ? new Date(formData.date_of_birth).toLocaleDateString() : "Not set"}</div>
              )}
            </div>

            {/* Driver-specific fields */}
            {showDriverFields && (
              <div>
                <Label>License Expiry</Label>
                {isEditing ? (
                  <Input name="license_expiry" type="date" value={formData.license_expiry} onChange={handleInputChange} />
                ) : (
                  <div className="text-zinc-900">{formData.license_expiry ? new Date(formData.license_expiry).toLocaleDateString() : "Not set"}</div>
                )}
              </div>
            )}
          </div>
        </Card>

        {/* Safety Certifications - Only for Safety Officers */}
        {showCertifications && (
          <Card className="p-6">
            <h2 className="mb-5 font-bold text-lg text-zinc-900">Safety Certifications</h2>
            <div className="grid gap-3">
              <Card className="p-4">
                <h3 className="font-semibold mb-3">Current Certifications</h3>
                <div className="grid gap-2">
                  {[
                    { code: "CO", name: "COSHH Certificate", expiry: "Dec 31, 2027" },
                    { code: "HS", name: "Height Safety", expiry: "Mar 15, 2028" },
                    { code: "FA", name: "First Aid", expiry: "Jun 30, 2028" },
                    { code: "TR", name: "Traffic Management", expiry: "Aug 31, 2027" },
                  ].map((cert) => (
                    <div key={cert.code} className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-zinc-200 flex items-center justify-center text-sm font-bold text-zinc-700">
                        {cert.code}
                      </div>
                      <div className="flex-1">
                        <span className="font-medium text-zinc-900">{cert.name}</span>
                        <div className="text-xs text-zinc-500">Valid until: {cert.expiry}</div>
                      </div>
                      <Badge tone="emerald">Valid</Badge>
                    </div>
                  ))}
                </div>
              </Card>
              <Card className="p-4">
                <h3 className="font-semibold mb-3">Renewal Schedule</h3>
                <ul className="list-disc pl-5 space-y-2 text-sm text-zinc-600">
                  <li>COSHH: Renew by Dec 31, 2027</li>
                  <li>Height Safety: Renew by Mar 15, 2028</li>
                  <li>First Aid: Renew by Jun 30, 2028</li>
                  <li>Traffic Mgmt: Renew by Aug 31, 2027</li>
                </ul>
              </Card>
            </div>
          </Card>
        )}

        {/* Change Password Section */}
        <Card className="p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-lg font-bold text-zinc-900">Change Password</h2>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowPasswordForm(!showPasswordForm)}
            >
              {showPasswordForm ? "Hide" : "Change Password"}
            </Button>
          </div>

          {showPasswordForm && (
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <Label>New Password</Label>
                <Input
                  name="new_password"
                  type="password"
                  value={passwordData.new_password}
                  onChange={handlePasswordChange}
                  placeholder="Enter new password"
                  required
                />
              </div>
              <div>
                <Label>Confirm Password</Label>
                <Input
                  name="confirm_password"
                  type="password"
                  value={passwordData.confirm_password}
                  onChange={handlePasswordChange}
                  placeholder="Confirm new password"
                  required
                />
              </div>
              <div className="md:col-span-2">
                <Button
                  onClick={handleChangePassword}
                  disabled={saving}
                  className="bg-zinc-900 text-white"
                >
                  {saving ? "Updating..." : "Update Password"}
                </Button>
              </div>
            </div>
          )}
        </Card>

        {/* Sign Out Button */}
        <Button
          onClick={handleSignOut}
          className="w-full bg-rose-50 text-rose-700 hover:bg-rose-100"
        >
          <svg className="mr-2 h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
          </svg>
          Sign Out
        </Button>
      </div>
    </PageShell>
  );
}