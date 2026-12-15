import { useState } from "react";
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
const seed = [
  ["Anne Klein Fit-Out", "Anne Klein", "Trinoma", "Active"],
  ["Calvin Klein Renovation", "Calvin Klein", "Mall of Asia", "Active"],
  ["Warehouse Expansion", "RILCO", "Pasig", "Planning"],
];
export default function AdminProjectsPage() {
  const [open, setOpen] = useState(false);
  const [projects, setProjects] = useState(seed);
  const add = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setProjects((v) => [
      [
        String(f.get("name")),
        String(f.get("client")),
        String(f.get("location")),
        "Planning",
      ],
      ...v,
    ]);
    setOpen(false);
  };
  return (
    <PageShell title="Projects" subtitle="Manage project sites and assignments">
      <div className="mb-5 flex gap-3">
        <Input placeholder="Search projects..." />
        <Button
          onClick={() => setOpen(true)}
          className="shrink-0 bg-zinc-900 text-white"
        >
          <Icon name="fa-plus" className="mr-2" />
          New Project
        </Button>
      </div>
      <Card className="scrollbar-thin max-h-[600px] overflow-y-auto overflow-x-hidden">
        <table className="w-full text-left text-sm">
          <thead className="sticky top-0 z-10 bg-zinc-900 text-[10px] uppercase tracking-widest text-white">
            <tr>
              <th className="px-5 py-4">Project</th>
              <th>Client</th>
              <th>Location</th>
              <th>Status</th>
              <th className="pr-5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {projects.map((p, i) => (
              <tr key={p[0]} className="border-t border-zinc-100">
                <td className="px-5 py-4 font-semibold">{p[0]}</td>
                <td>{p[1]}</td>
                <td>{p[2]}</td>
                <td>
                  <Badge tone={p[3] === "Active" ? "emerald" : "amber"}>
                    {p[3]}
                  </Badge>
                </td>
                <td className="pr-5 text-right">
                  <button className="h-9 w-9 rounded-lg hover:bg-zinc-100">
                    <Icon name="fa-pen" />
                  </button>
                  <button
                    onClick={() =>
                      setProjects((v) => v.filter((_, n) => n !== i))
                    }
                    className="h-9 w-9 rounded-lg text-rose-500 hover:bg-rose-50"
                  >
                    <Icon name="fa-trash" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
      {open && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-zinc-950/40 p-4">
          <form
            onSubmit={add}
            className="w-full max-w-lg rounded-[24px] bg-white p-6"
          >
            <div className="mb-5 flex justify-between">
              <h2 className="text-lg font-bold">New Project</h2>
              <button type="button" onClick={() => setOpen(false)}>
                <Icon name="fa-xmark" />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <Label>Project name</Label>
                <Input name="name" required />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Client</Label>
                  <Input name="client" required />
                </div>
                <div>
                  <Label>Location</Label>
                  <Input name="location" required />
                </div>
              </div>
              <div>
                <Label>Category</Label>
                <Select className="w-full">
                  <option>Construction</option>
                  <option>Renovation</option>
                  <option>Maintenance</option>
                </Select>
              </div>
              <Button className="w-full bg-zinc-900 text-white">
                Create Project
              </Button>
            </div>
          </form>
        </div>
      )}
    </PageShell>
  );
}
