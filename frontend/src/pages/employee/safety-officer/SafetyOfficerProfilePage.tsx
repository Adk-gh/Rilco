import PageShell from "../../../components/common/PageShell";
import { Badge, Button, Card, Input, Label } from "../../../components/common/ui";

export default function SafetyOfficerProfilePage() {
  return (
    <PageShell
      persona="employee"
      title="My Profile"
      subtitle="Manage your personal information and safety certifications"
    >
      <div className="grid gap-6 xl:grid-cols-[.8fr_1.2fr]">
        <Card className="p-6 text-center">
          <div className="mx-auto grid h-24 w-24 place-items-center rounded-full bg-blue-100 text-2xl font-bold text-blue-700">
            MS
          </div>
          <h2 className="mt-4 text-xl font-bold">Marco Santos</h2>
          <p className="text-sm text-zinc-500">Safety Officer · RIL-0034</p>
          <div className="mt-6 space-y-3 rounded-2xl bg-zinc-50 p-4 text-left text-sm">
            <div>
              <Label>Role</Label>
              <div>Safety Officer</div>
            </div>
            <div>
              <Label>Department</Label>
              <div>Safety Department</div>
            </div>
            <div>
              <Label>Certifications</Label>
              <div>
                <Badge tone="emerald">COSHH Certified</Badge>
                <Badge tone="emerald">Height Safety</Badge>
                <Badge tone="emerald">First Aid</Badge>
              </div>
            </div>
            <div>
              <Label>Employment</Label>
              <div>Regular</div>
            </div>
            <div>
              <Label>Date hired</Label>
              <div>January 15, 2024</div>
            </div>
          </div>
        </Card>
        <Card className="p-6">
          <h2 className="mb-4 font-bold">Personal Information</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <Label>Full Name</Label>
              <Input defaultValue="Marco Santos" />
            </div>
            <div>
              <Label>Employee ID</Label>
              <Input defaultValue="RIL-0034" />
            </div>
            <div>
              <Label>Email</Label>
              <Input defaultValue="marco@rilco.com" />
            </div>
            <div>
              <Label>Phone</Label>
              <Input defaultValue="+63 917 555 0304" />
            </div>
            <div>
              <Label>Address</Label>
              <Input defaultValue="Quezon City, Metro Manila" />
            </div>
            <div>
              <Label>Date of Birth</Label>
              <Input type="date" />
            </div>
          </div>

          <h2 className="mb-4 mt-6 font-bold">Safety Certifications</h2>
          <div className="grid gap-3">
            <Card className="p-4">
              <h3 className="font-semibold mb-3">Current Certifications</h3>
              <div className="grid gap-2">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-zinc-200 flex items-center justify-center text-sm font-bold">CO</div>
                  <div>
                    <span className="font-medium">COSHH Certificate</span>
                    <span className="text-xs text-zinc-500">Valid until: Dec 31, 2027</span>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-zinc-200 flex items-center justify-center text-sm font-bold">HS</div>
                  <div>
                    <span className="font-medium">Height Safety</span>
                    <span className="text-xs text-zinc-500">Valid until: Mar 15, 2028</span>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-zinc-200 flex items-center justify-center text-sm font-bold">FA</div>
                  <div>
                    <span className="font-medium">First Aid</span>
                    <span className="text-xs text-zinc-500">Valid until: Jun 30, 2028</span>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-zinc-200 flex items-center justify-center text-sm font-bold">TR</div>
                  <div>
                    <span className="font-medium">Traffic Management</span>
                    <span className="text-xs text-zinc-500">Valid until: Aug 31, 2027</span>
                  </div>
                </div>
              </div>
            </Card>
            <Card className="p-4">
              <h3 className="font-semibold mb-3">Renewal Schedule</h3>
              <ul className="list-disc pl-5 space-y-2 text-sm">
                <li>COSHH: Renew by Dec 31, 2027</li>
                <li>Height Safety: Renew by Mar 15, 2028</li>
                <li>First Aid: Renew by Jun 30, 2028</li>
                <li>Traffic Mgmt: Renew by Aug 31, 2027</li>
              </ul>
            </Card>
          </div>
        </Card>
      </div>
    </PageShell>
  );
}