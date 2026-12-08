import { useState } from "react";
import PageShell from "../../components/common/PageShell";
import { Badge, Button, Card, Icon } from "../../components/common/ui";
type Status = "pending" | "approved" | "rejected";
const initial = [
  {
    id: 1,
    name: "Carla Mendoza",
    type: "Vacation Leave",
    dates: "Sep 3–5, 2026",
    days: 3,
    status: "pending" as Status,
    reason: "Family trip and personal rest.",
  },
  {
    id: 2,
    name: "Jerome Tan",
    type: "Sick Leave",
    dates: "Sep 1, 2026",
    days: 1,
    status: "pending" as Status,
    reason: "Medical checkup and recovery.",
  },
  {
    id: 3,
    name: "Liza Ramos",
    type: "Emergency Leave",
    dates: "Aug 31, 2026",
    days: 1,
    status: "approved" as Status,
    reason: "Urgent family matter.",
  },
];
export default function AdminLeavePage() {
  const [tab, setTab] = useState<Status>("pending");
  const [items, setItems] = useState(initial);
  const change = (id: number, status: Status) =>
    setItems((v) => v.map((x) => (x.id === id ? { ...x, status } : x)));
  return (
    <PageShell
      title="Leave Requests"
      subtitle="Review and manage employee leave applications"
    >
      <div className="mb-5 flex gap-2 rounded-2xl border border-zinc-200 bg-white p-2">
        {(["pending", "approved", "rejected"] as Status[]).map((s) => (
          <button
            key={s}
            onClick={() => setTab(s)}
            className={`rounded-xl px-4 py-2 text-sm font-semibold capitalize ${tab === s ? "bg-zinc-900 text-white" : "text-zinc-500 hover:bg-zinc-50"}`}
          >
            {s}{" "}
            <span className="ml-1 opacity-70">
              {items.filter((x) => x.status === s).length}
            </span>
          </button>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
        {items
          .filter((x) => x.status === tab)
          .map((x) => (
            <Card className="p-5" key={x.id}>
              <div className="flex justify-between">
                <div>
                  <h2 className="font-bold">{x.name}</h2>
                  <p className="text-xs text-zinc-400">
                    Applied August 29, 2026
                  </p>
                </div>
                <Badge
                  tone={
                    x.status === "pending"
                      ? "amber"
                      : x.status === "approved"
                        ? "emerald"
                        : "rose"
                  }
                >
                  {x.status}
                </Badge>
              </div>
              <div className="my-5 rounded-2xl bg-zinc-50 p-4">
                <div className="text-sm font-semibold">{x.type}</div>
                <div className="mt-1 text-xs text-zinc-500">
                  {x.dates} · {x.days} day{x.days > 1 ? "s" : ""}
                </div>
              </div>
              <p className="min-h-10 text-sm text-zinc-600">{x.reason}</p>
              {x.status === "pending" && (
                <div className="mt-5 flex gap-2">
                  <Button
                    onClick={() => change(x.id, "approved")}
                    className="flex-1 bg-emerald-600 text-white"
                  >
                    <Icon name="fa-check" className="mr-2" />
                    Approve
                  </Button>
                  <Button
                    onClick={() => change(x.id, "rejected")}
                    className="flex-1 bg-rose-50 text-rose-700"
                  >
                    <Icon name="fa-xmark" className="mr-2" />
                    Reject
                  </Button>
                </div>
              )}
            </Card>
          ))}
      </div>
      {!items.some((x) => x.status === tab) && (
        <Card className="grid place-items-center p-16 text-center">
          <Icon name="fa-inbox" className="mb-4 text-3xl text-zinc-300" />
          <p className="font-semibold">No {tab} requests</p>
        </Card>
      )}
    </PageShell>
  );
}
