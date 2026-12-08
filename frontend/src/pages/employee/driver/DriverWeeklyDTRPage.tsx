import DriverHeader from "./DriverHeader";
import { Badge, Card } from "../../../components/common/ui";
export default function DriverWeeklyDTRPage() {
  return (
    <>
      <DriverHeader title="Weekly DTR" subtitle="August 24–30, 2026" />
      <main className="mx-auto max-w-md space-y-5 p-4 pb-24">
        <Card className="bg-zinc-900 p-6 text-white">
          <div className="text-xs uppercase tracking-widest text-zinc-400">
            Total Hours
          </div>
          <div className="mono mt-2 text-4xl font-semibold">44.5</div>
          <div className="mt-5 grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-white/10 p-3">
              <div className="text-xs text-zinc-400">Regular</div>
              <div className="mono mt-1 text-xl">40.0</div>
            </div>
            <div className="rounded-2xl bg-white/10 p-3">
              <div className="text-xs text-zinc-400">Overtime</div>
              <div className="mono mt-1 text-xl">4.5</div>
            </div>
          </div>
        </Card>
        <Card className="p-5">
          <h2 className="mb-4 font-bold">Daily Log</h2>
          {[
            ["Monday", "8.0", "Complete"],
            ["Tuesday", "9.5", "Complete"],
            ["Wednesday", "8.0", "Complete"],
            ["Thursday", "10.0", "Complete"],
            ["Friday", "9.0", "Complete"],
          ].map((x) => (
            <div
              key={x[0]}
              className="flex items-center justify-between border-t border-zinc-100 py-4 first:border-0"
            >
              <div>
                <div className="font-semibold">{x[0]}</div>
                <div className="text-xs text-zinc-400">2 project locations</div>
              </div>
              <div className="text-right">
                <div className="mono font-semibold">{x[1]} hrs</div>
                <Badge tone="emerald">{x[2]}</Badge>
              </div>
            </div>
          ))}
        </Card>
      </main>
    </>
  );
}
