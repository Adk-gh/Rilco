import DriverHeader from "./DriverHeader";
import { Badge, Card, Icon } from "../../../components/common/ui";
export default function DriverTripsPage() {
  return (
    <>
      <DriverHeader
        title="Trips"
        subtitle="Track active and completed routes"
      />
      <main className="mx-auto max-w-md space-y-5 p-4 pb-24">
        <Card className="border-blue-200 bg-blue-50 p-5">
          <div className="flex justify-between">
            <div>
              <Badge tone="blue">In Transit</Badge>
              <h2 className="mt-3 text-lg font-bold">
                Calvin Klein Renovation
              </h2>
              <p className="text-sm text-zinc-500">Trinoma → Mall of Asia</p>
            </div>
            <Icon name="fa-truck" className="text-2xl text-blue-600" />
          </div>
          <div className="mt-5 grid grid-cols-2 gap-3 text-sm">
            <div>
              <div className="text-xs text-zinc-400">Started</div>
              <div className="mono font-semibold">10:42 AM</div>
            </div>
            <div>
              <div className="text-xs text-zinc-400">Elapsed</div>
              <div className="mono font-semibold">1h 24m</div>
            </div>
          </div>
        </Card>
        <Card className="p-5">
          <h2 className="mb-4 font-bold">Recent Trips</h2>
          {[
            ["Anne Klein Fit-Out", "Trinoma", "7:45 AM–10:25 AM", "2h 40m"],
            ["Warehouse Expansion", "Pasig", "Yesterday", "5h 15m"],
            ["Lacoste Store", "Uptown Taguig", "Aug 29", "7h 30m"],
          ].map((x) => (
            <div
              key={x[0]}
              className="border-t border-zinc-100 py-4 first:border-0"
            >
              <div className="flex justify-between">
                <div>
                  <div className="text-sm font-semibold">{x[0]}</div>
                  <div className="text-xs text-zinc-400">
                    {x[1]} · {x[2]}
                  </div>
                </div>
                <span className="mono text-sm font-semibold">{x[3]}</span>
              </div>
            </div>
          ))}
        </Card>
      </main>
    </>
  );
}
