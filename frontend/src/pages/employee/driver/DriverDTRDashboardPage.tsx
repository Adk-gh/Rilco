import { useState } from "react";
import DriverHeader from "./DriverHeader";
import { Button, Card, Input, Label, Select } from "../../../components/common/ui";
export default function DriverDTRDashboardPage() {
  const [punches, setPunches] = useState<Record<string, string>>({});
  const labels = ["AM IN", "AM OUT", "PM IN", "PM OUT", "OT IN", "OT OUT"];
  return (
    <>
      <DriverHeader title="Daily Time Record" subtitle="Simple punch entry" />
      <main className="mx-auto max-w-md space-y-5 p-4 pb-24">
        <Card className="p-5">
          <div className="grid grid-cols-2 gap-3">
            {labels.map((l) => (
              <button
                key={l}
                onClick={() =>
                  setPunches((v) => ({
                    ...v,
                    [l]: new Date().toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    }),
                  }))
                }
                className="rounded-2xl border border-zinc-200 p-5 text-left"
              >
                <div className="text-[10px] font-bold tracking-widest text-zinc-400">
                  {l}
                </div>
                <div className="mono mt-2 font-semibold">
                  {punches[l] || "--:--"}
                </div>
              </button>
            ))}
          </div>
        </Card>
        <Card className="space-y-4 p-5">
          <div>
            <Label>Projects</Label>
            <Select multiple className="h-28 w-full">
              <option>Anne Klein</option>
              <option>Calvin Klein</option>
              <option>Lacoste</option>
            </Select>
          </div>
          <div>
            <Label>Locations</Label>
            <Select multiple className="h-28 w-full">
              <option>Trinoma</option>
              <option>Mall of Asia</option>
              <option>Uptown Taguig</option>
            </Select>
          </div>
          <div>
            <Label>Notes</Label>
            <textarea className="min-h-24 w-full rounded-xl border border-zinc-200 p-3 text-sm" />
          </div>
          <Button className="w-full bg-zinc-900 text-white">
            Submit Daily Record
          </Button>
        </Card>
      </main>
    </>
  );
}
