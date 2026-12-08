import PageShell from "../../../components/common/PageShell";
import { Button, Card, Input, Label } from "../../../components/common/ui";
export default function OfficeStaffProfilePage() {
  return (
    <PageShell
      persona="employee"
      title="My Profile"
      subtitle="Manage your personal information and account"
    >
      <div className="grid gap-6 xl:grid-cols-[.8fr_1.2fr]">
        <Card className="p-6 text-center">
          <div className="mx-auto grid h-24 w-24 place-items-center rounded-full bg-blue-100 text-2xl font-bold text-blue-700">
            MS
          </div>
          <h2 className="mt-4 text-xl font-bold">Mika Santos</h2>
          <p className="text-sm text-zinc-500">RIL-0012 · Administration</p>
          <div className="mt-6 space-y-3 rounded-2xl bg-zinc-50 p-4 text-left text-sm">
            <div>
              <Label>Employment</Label>Regular
            </div>
            <div>
              <Label>Date hired</Label>January 15, 2024
            </div>
            <div>
              <Label>Status</Label>Active
            </div>
          </div>
        </Card>
        <Card className="p-6">
          <h2 className="mb-5 font-bold">Contact Information</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <Label>Email</Label>
              <Input defaultValue="mika@rilco.com" />
            </div>
            <div>
              <Label>Phone</Label>
              <Input defaultValue="+63 917 555 0101" />
            </div>
            <div className="md:col-span-2">
              <Label>Address</Label>
              <Input defaultValue="Quezon City, Metro Manila" />
            </div>
          </div>
          <h2 className="mb-4 mt-8 font-bold">Change Password</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <Label>New password</Label>
              <Input type="password" />
            </div>
            <div>
              <Label>Confirm password</Label>
              <Input type="password" />
            </div>
          </div>
          <Button className="mt-6 bg-zinc-900 text-white">Save Changes</Button>
        </Card>
      </div>
    </PageShell>
  );
}
