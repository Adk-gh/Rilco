import { useHistory } from "react-router-dom";
import { useAuth } from "../../../contexts/AuthContext";

import DriverHeader from "./DriverHeader";
import { Button, Card, Icon } from "../../../components/common/ui";

export default function DriverProfilePage() {
  const history = useHistory();
  const { logout } = useAuth();

  const handleSignOut = async () => {
    await logout();
    history.replace("/login");
  };

  return (
    <>
      <DriverHeader
        title="Profile"
        subtitle="Account and driver information"
      />

      <main className="mx-auto max-w-md space-y-5 p-4 pb-24">
        <Card className="p-6 text-center">
          <div className="mx-auto grid h-24 w-24 place-items-center rounded-full bg-zinc-900 text-2xl font-bold text-white">
            MR
          </div>

          <h2 className="mt-4 text-xl font-bold">Marco Reyes</h2>

          <p className="text-sm text-zinc-500">
            Company Driver · RIL-0024
          </p>
        </Card>

        <Card className="overflow-hidden">
          {[
            ["fa-envelope", "Email", "marco@rilco.com"],
            ["fa-phone", "Contact", "+63 917 555 0204"],
            ["fa-id-card", "License Expiry", "March 14, 2028"],
          ].map(([icon, label, value]) => (
            <div
              key={label}
              className="flex items-center gap-4 border-t border-zinc-100 p-4 first:border-0"
            >
              <div className="grid h-10 w-10 place-items-center rounded-xl bg-zinc-100">
                <Icon name={icon} />
              </div>

              <div>
                <div className="text-xs text-zinc-400">{label}</div>
                <div className="text-sm font-semibold">{value}</div>
              </div>
            </div>
          ))}
        </Card>

        <Card className="overflow-hidden">
          <button
            type="button"
            className="flex w-full items-center justify-between p-4 text-sm font-semibold"
          >
            <span>
              <Icon name="fa-key" className="mr-3" />
              Change Password
            </span>

            <Icon name="fa-chevron-right" />
          </button>

          <button
            type="button"
            className="flex w-full items-center justify-between border-t border-zinc-100 p-4 text-sm font-semibold"
          >
            <span>
              <Icon name="fa-file-lines" className="mr-3" />
              Company Policies
            </span>

            <Icon name="fa-chevron-right" />
          </button>
        </Card>

        <Button
          type="button"
          onClick={handleSignOut}
          className="w-full bg-rose-50 text-rose-700"
        >
          <Icon name="fa-right-from-bracket" className="mr-2" />
          Sign Out
        </Button>
      </main>
    </>
  );
}