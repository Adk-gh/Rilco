import type { ReactNode } from "react";
import { useAuth } from "../contexts/AuthContext";

import Header from "../components/layout/Header";
import Sidebar from "../components/layout/Sidebar";

interface AdminLayoutProps {
  children: ReactNode;
}

export default function AdminLayout({
  children,
}: AdminLayoutProps) {
  const { user } = useAuth();

  const name = user?.user_metadata?.full_name || "Administrator";
  const initials = name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return (
    <div className="min-h-screen bg-zinc-50">
      <Header
        title="RILCO SYS"
        subtitle="Administration"
        role="Administrator"
        name={name}
        initials={initials}
      />

      <div className="flex min-h-[calc(100vh-80px)]">
        <Sidebar role="admin" />

        <main className="min-w-0 flex-1 overflow-x-hidden p-6">
          {children}
        </main>
      </div>
    </div>
  );
}