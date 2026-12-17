import type { ReactNode } from "react";

import Header from "../components/layout/Header";
import Sidebar from "../components/layout/Sidebar";
import { useUserIdentity } from "../hooks/useUserIdentity";

interface EmployeeLayoutProps {
  children: ReactNode;
  role?: "employee" | "safety";
}

export default function EmployeeLayout({
  children,
  role = "employee",
}: EmployeeLayoutProps) {
  const { name, role: profileRole } = useUserIdentity(
    "Employee",
    role === "safety" ? "Safety Officer" : "Employee"
  );
  const initials = name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return (
    // Ionic's structure.css locks <body> (position:fixed; overflow:hidden),
    // so the document itself can never scroll. This layout must therefore
    // own its scrolling: fixed-height column, scrollable sidebar and main.
    <div className="flex h-screen flex-col overflow-hidden bg-zinc-50">
      <Header
        role={profileRole}
        name={name}
        initials={initials}
      />

      <div className="flex min-h-0 flex-1">
        <div className="min-h-0 shrink-0 overflow-y-auto scrollbar-thin">
          <Sidebar role={role} />
        </div>

        <main className="scrollbar-thin min-w-0 flex-1 overflow-y-auto p-6">
          {children}
        </main>
      </div>
    </div>
  );
}