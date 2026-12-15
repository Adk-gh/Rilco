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
    // Ionic's structure.css locks <body> (position:fixed; overflow:hidden),
    // so the document itself can never scroll. This layout must therefore
    // own its scrolling: fixed-height column, scrollable sidebar and main.
    <div className="flex h-screen flex-col overflow-hidden bg-zinc-50">
      <Header
        title="RILCO BUILDERS"
        subtitle="Administration"
        role="Administrator"
        name={name}
        initials={initials}
      />

      <div className="flex min-h-0 flex-1">
        <div className="min-h-0 shrink-0 overflow-y-auto scrollbar-thin">
          <Sidebar role="admin" />
        </div>

        <main className="scrollbar-thin min-w-0 flex-1 overflow-y-auto p-6">
          {children}
        </main>
      </div>
    </div>
  );
}