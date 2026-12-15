import type { ReactNode } from "react";
import { useAuth } from "../contexts/AuthContext";

import Header from "../components/layout/Header";
import Sidebar from "../components/layout/Sidebar";

interface EmployeeLayoutProps {
  children: ReactNode;
  role?: "employee" | "safety";
}

export default function EmployeeLayout({
  children,
  role = "employee",
}: EmployeeLayoutProps) {
  const { user } = useAuth();

  const name = user?.user_metadata?.full_name || "Employee";
  const initials = name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  const roleLabel = role === "safety" ? "Safety Officer" : "Employee";

  return (
    <div className="min-h-screen bg-zinc-50">
      <Header
        title="RILCO BUILDERS"
        subtitle={roleLabel}
        role={roleLabel}
        name={name}
        initials={initials}
      />

      <div className="flex min-h-[calc(100vh-80px)]">
        <Sidebar role={role} />

        <main className="min-w-0 flex-1 overflow-x-hidden p-6">
          {children}
        </main>
      </div>
    </div>
  );
}