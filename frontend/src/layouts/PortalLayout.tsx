import type { ReactNode } from "react";

import AdminLayout from "./AdminLayout";
import EmployeeLayout from "./EmployeeLayout";

type PortalRole = "admin" | "employee" | "safety";

interface PortalLayoutProps {
  role: PortalRole;
  children: ReactNode;
}

export default function PortalLayout({
  role,
  children,
}: PortalLayoutProps) {
  if (role === "admin") {
    return <AdminLayout>{children}</AdminLayout>;
  }

  return (
    <EmployeeLayout role={role}>
      {children}
    </EmployeeLayout>
  );
}