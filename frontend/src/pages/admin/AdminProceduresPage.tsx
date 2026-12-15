import { useState } from "react";
import PageShell from "../../components/common/PageShell";
import {
  Button,
  Card,
  Icon,
  Input,
  Label,
  Select,
} from "../../components/common/ui";
const start = [
  ["Attendance and Timekeeping Policy", "Human Resources", "PDF"],
  ["Site Safety Protocol", "Safety", "PDF"],
  ["Vehicle Dispatch Procedure", "Logistics", "DOCX"],
];
export default function AdminProceduresPage() {
  const [rows, setRows] = useState(start);
  const [q, setQ] = useState("");
  const add = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setRows((v) => [
      [String(f.get("title")), String(f.get("department")), "PDF"],
      ...v,
    ]);
    e.currentTarget.reset();
  };
  return (
    <PageShell
      title="Procedures"
      subtitle="Publish and maintain company procedures"
    >
      <Card className="mb-6 p-5">
        <h2 className="mb-4 font-bold">Add New Procedure</h2>
        <form
          onSubmit={add}
          className="grid gap-3 md:grid-cols-[1.5fr_1fr_1fr_auto]"
        >
          <div>
            <Label>Title</Label>
            <Input name="title" required />
          </div>
          <div>
            <Label>Department</Label>
            <Select name="department" className="w-full">
              <option>Human Resources</option>
              <option>Safety</option>
              <option>Logistics</option>
            </Select>
          </div>
          <div>
            <Label>Document</Label>
            <Input type="file" />
          </div>
          <div className="self-end">
            <Button className="bg-zinc-900 text-white">
              <Icon name="fa-plus" className="mr-2" />
              Add
            </Button>
          </div>
        </form>
      </Card>
      <div className="mb-4">
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search procedures..."
        />
      </div>
      <Card className="scrollbar-thin max-h-[600px] overflow-y-auto overflow-x-hidden">
        <table className="w-full text-left text-sm">
          <thead className="sticky top-0 z-10 bg-zinc-900 text-[10px] uppercase tracking-widest text-white">
            <tr>
              <th className="px-5 py-4">Procedure</th>
              <th>Department</th>
              <th>File</th>
              <th className="pr-5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows
              .filter((r) => r[0].toLowerCase().includes(q.toLowerCase()))
              .map((r, i) => (
                <tr className="border-t border-zinc-100" key={r[0]}>
                  <td className="px-5 py-4 font-semibold">{r[0]}</td>
                  <td>{r[1]}</td>
                  <td>{r[2]}</td>
                  <td className="pr-5 text-right">
                    <button className="h-9 w-9 rounded-lg hover:bg-zinc-100">
                      <Icon name="fa-pen" />
                    </button>
                    <button
                      onClick={() =>
                        setRows((v) => v.filter((_, n) => n !== i))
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
    </PageShell>
  );
}
