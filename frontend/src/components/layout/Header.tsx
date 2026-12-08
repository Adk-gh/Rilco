import { useEffect, useRef, useState } from "react";
import { useHistory } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import { getUserRole } from "../../utils/roleUtils";

import { Icon, PageTitle } from "../common/ui";

export default function Header({
  title,
  subtitle,
  tone = "dark",
}: {
  title: string;
  subtitle: string;
  tone?: "dark" | "blue" | "amber";
}) {
  const { user, logout } = useAuth();
  const history = useHistory();
  const menuRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);

  const userRole = getUserRole(user) || "User";
  const name = user?.user_metadata?.full_name || "Employee";

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  const initials = getInitials(name);

  const c = {
    dark: "bg-zinc-900 text-white",
    blue: "bg-blue-100 text-blue-700",
    amber: "bg-amber-100 text-amber-700",
  }[tone];

  useEffect(() => {
    const closeMenu = (event: MouseEvent) => {
      if (
        menuRef.current &&
        !menuRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", closeMenu);

    return () => {
      document.removeEventListener("mousedown", closeMenu);
    };
  }, []);

  const signOut = async () => {
    await logout();
    setOpen(false);
    history.replace("/login");
  };

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between border-b border-zinc-200/60 bg-zinc-50/80 px-8 py-5 backdrop-blur-md">
      <PageTitle title={title} subtitle={subtitle} />

      <div ref={menuRef} className="relative">
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          className="flex items-center gap-3 rounded-xl px-2 py-1.5 transition hover:bg-zinc-100"
          aria-haspopup="menu"
          aria-expanded={open}
        >
          <div className="text-right">
            <div className="text-sm font-semibold">{name}</div>
            <div className="text-xs text-zinc-400">{userRole}</div>
          </div>

          <div
            className={`grid h-10 w-10 place-items-center rounded-full text-xs font-bold ${c}`}
          >
            {initials}
          </div>

          <Icon
            name={open ? "fa-chevron-up" : "fa-chevron-down"}
            className="text-xs text-zinc-400"
          />
        </button>

        {open && (
          <div
            role="menu"
            className="absolute right-0 mt-2 w-52 overflow-hidden rounded-xl border border-zinc-200 bg-white p-1.5 shadow-lg"
          >
            <div className="border-b border-zinc-100 px-3 py-2">
              <div className="text-sm font-semibold">{name}</div>
              <div className="text-xs text-zinc-400">{userRole}</div>
            </div>

            <button
              type="button"
              role="menuitem"
              onClick={() => history.push("/profile")}
              className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm text-zinc-600 hover:bg-zinc-50"
            >
              <Icon name="fa-user" />
              Profile
            </button>

            <button
              type="button"
              role="menuitem"
              onClick={signOut}
              className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm text-rose-600 hover:bg-rose-50"
            >
              <Icon name="fa-right-from-bracket" />
              Sign out
            </button>
          </div>
        )}
      </div>
    </header>
  );
}