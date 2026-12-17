import type { ReactNode } from "react";
import { NavLink } from "react-router-dom";

import { navigation } from "../config/navigation";
import { Icon } from "../components/common/ui";

type DriverLayoutProps = {
  children: ReactNode;
};

export default function DriverLayout({
  children,
}: DriverLayoutProps) {
  return (
    // Ionic's structure.css locks <body> (position:fixed; overflow:hidden),
    // so the document itself can never scroll. This layout must therefore
    // own its scrolling: a fixed-height, scrollable column.
    <div className="h-screen overflow-y-auto scrollbar-thin bg-zinc-50 pb-32">
      {children}

      <nav className="safe-bottom fixed bottom-3 left-1/2 z-40 flex -translate-x-1/2 gap-2 rounded-full border border-zinc-200 bg-white/95 p-2 shadow-lg backdrop-blur">
        {navigation.driver.map((item) => (
          <NavLink
            key={item.to}
            exact={item.to === "/driver"}
            to={item.to}
            className="grid h-11 w-11 place-items-center rounded-full text-zinc-400 transition hover:bg-zinc-100"
            activeClassName="bg-zinc-900 text-white"
            title={item.label}
          >
            <Icon name={item.icon} />
          </NavLink>
        ))}
      </nav>
    </div>
  );
}