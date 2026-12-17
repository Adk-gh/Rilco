import { Link, useLocation } from "react-router-dom";

import { navigation } from "../../config/navigation";
import { Icon } from "../common/ui";

type SidebarRole = "admin" | "employee" | "safety";

type SidebarProps = {
  role: SidebarRole;
};

export default function Sidebar({
  role,
}: SidebarProps) {
  const items = navigation[role] ?? [];
  const { pathname } = useLocation();

  return (
    // min-h-full keeps the white panel and border spanning the full column
    // height when the links are shorter than the viewport (the layout wraps
    // this aside in a scrollable flex item).
    <aside className="min-h-full w-64 border-r border-zinc-200 bg-white">
      <nav className="space-y-1 p-4">
        {items.map((item) => {
          // Exact match only — react-router's default prefix match kept
          // "Dashboard" (/admin) highlighted on every /admin/* page.
          const active = pathname === item.to;
          return (
            <Link
              key={item.to}
              to={item.to}
              aria-current={active ? "page" : undefined}
              className={`flex items-center gap-3 rounded-lg px-3 py-2 transition ${
                active
                  ? "bg-zinc-900 text-white"
                  : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"
              }`}
            >
              <Icon name={item.icon} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
