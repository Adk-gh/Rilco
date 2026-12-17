import { useEffect, useRef, useState } from "react";
import { useHistory, useLocation } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import { getPageHeader } from "../../config/navigation";
import { getUserRole } from "../../utils/roleUtils";
import { IonIcon } from "@ionic/react";
import {
  chevronDownOutline,
  logOutOutline,
  personOutline,
} from "ionicons/icons";

type HeaderProps = {
  /** Optional override for the dynamic page title (route-based by default). */
  title?: string;
  /** Optional override for the dynamic page description. */
  subtitle?: string;
  /** Role label shown under the user's name in the account menu area. */
  role: string;
  /** Display name of the signed-in user. */
  name: string;
  /** Two-letter avatar initials. */
  initials: string;
};

const AVATAR =
  "grid place-items-center rounded-full bg-gradient-to-br from-zinc-600 to-zinc-900 font-bold text-white";
const ONLINE_DOT = "absolute rounded-full bg-emerald-500 ring-2 ring-white";

export default function Header({ title, subtitle, role, name, initials }: HeaderProps) {
  const { logout, user } = useAuth();
  const history = useHistory();
  const { pathname } = useLocation();
  const menuRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);

  // Dynamic per-page heading — falls back to whatever the layout passed in.
  const page = getPageHeader(pathname);
  const heading = title ?? page.title;
  const description = subtitle ?? page.description;

  // Profile lives at a role-specific route — pick the right one for this user
  // based on their real auth role (not the display label), so an admin keeps
  // the admin sidebar on their profile page.
  const authRole = getUserRole(user);
  const profilePath =
    authRole === "Admin"
      ? "/admin/profile"
      : authRole === "Safety Officer"
        ? "/safety/profile"
        : "/employee/profile";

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

  // Close on Escape…
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  // …and whenever the route changes
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  const signOut = async () => {
    await logout();
    setOpen(false);
    history.replace("/login");
  };

  return (
    <header className="sticky top-0 z-30 border-b border-zinc-200/80 bg-white/85 backdrop-blur-xl">
      <div className="flex items-stretch">
        {/* Brand zone — exactly the sidebar's w-64 so the short divider below
            lands on the sidebar's right edge (x = 256px). */}
        <div className="flex w-64 shrink-0 items-center gap-2.5 px-5">
          <span
            className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-zinc-700 to-zinc-900 text-[11px] font-black tracking-tight text-white shadow-sm"
            title="RILCO Builders"
          >
            RB
          </span>
          <span className="truncate text-[13px] font-bold tracking-[0.14em] text-zinc-900">
            RILCO BUILDERS
          </span>
        </div>

        {/* Short divider — a real 1px slot in the row, centered vertically,
            sitting exactly on the sidebar's edge (x = 256px) so it reads as
            the sidebar line peeking up into the header. */}
        <span className="h-6 w-px shrink-0 self-center bg-zinc-200" aria-hidden="true" />

        {/* Page heading + account */}
        <div className="flex min-w-0 flex-1 items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="min-w-0">
            <h1 className="truncate text-base font-semibold tracking-tight text-zinc-900 sm:text-lg">
              {heading}
            </h1>
            <p className="mt-0.5 hidden truncate text-[13px] text-zinc-500 sm:block">
              {description}
            </p>
          </div>

          {/* Account */}
          <div ref={menuRef} className="relative shrink-0">
            <button
              type="button"
              onClick={() => setOpen((value) => !value)}
              className="flex items-center gap-2.5 rounded-full border border-zinc-200/90 bg-white py-1 pl-1 pr-2.5 shadow-sm transition-all hover:border-zinc-300 hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-300"
              aria-haspopup="menu"
              aria-expanded={open}
            >
              <span className="relative">
                <span className={`${AVATAR} h-8 w-8 text-[11px]`} aria-hidden="true">
                  {initials}
                </span>
                <span className={`${ONLINE_DOT} -bottom-px -right-px h-2.5 w-2.5`} />
              </span>
              <span className="hidden text-left sm:block">
                <span className="block max-w-[10rem] truncate text-[13px] font-semibold leading-tight text-zinc-900">
                  {name}
                </span>
                <span className="block text-[10px] font-medium uppercase tracking-wider leading-tight text-zinc-400">
                  {role}
                </span>
              </span>
              <IonIcon
                icon={chevronDownOutline}
                className={`h-3.5 w-3.5 text-zinc-400 transition-transform duration-200 ${
                  open ? "rotate-180" : ""
                }`}
              />
            </button>

            {open && (
              <div
                role="menu"
                className="absolute right-0 mt-2.5 w-64 origin-top-right animate-fade-in overflow-hidden rounded-2xl border border-zinc-200/80 bg-white p-1.5 shadow-xl shadow-zinc-900/10"
              >
                {/* Identity */}
                <div className="mb-1 flex items-center gap-3 border-b border-zinc-100 px-3 pb-3 pt-2.5">
                  <span className="relative shrink-0">
                    <span className={`${AVATAR} h-10 w-10 text-xs`} aria-hidden="true">
                      {initials}
                    </span>
                    <span className={`${ONLINE_DOT} -bottom-0.5 -right-0.5 h-3 w-3`} />
                  </span>
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-zinc-900">{name}</div>
                    <span className="mt-1 inline-block truncate rounded-full bg-zinc-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                      {role}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => history.push(profilePath)}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm font-medium text-zinc-600 transition hover:bg-zinc-50 hover:text-zinc-900"
                >
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-zinc-100 text-zinc-500">
                    <IonIcon icon={personOutline} className="h-4 w-4" />
                  </span>
                  View Profile
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={signOut}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm font-medium text-rose-600 transition hover:bg-rose-50"
                >
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-rose-50 text-rose-500">
                    <IonIcon icon={logOutOutline} className="h-4 w-4" />
                  </span>
                  Sign out
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
