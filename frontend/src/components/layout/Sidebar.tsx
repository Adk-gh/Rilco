import { NavLink } from "react-router-dom";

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

  return (
    <aside className="w-64 border-r border-zinc-200 bg-white">
      <nav className="space-y-1 p-4">
        {items.map((item) => (
          <NavLink
            key={item.to}
            exact={item.to === `/${role}`}
            to={item.to}
            className="flex items-center gap-3 rounded-lg px-3 py-2 text-zinc-600"
            activeClassName="bg-zinc-900 text-white"
          >
            <Icon name={item.icon} />
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}