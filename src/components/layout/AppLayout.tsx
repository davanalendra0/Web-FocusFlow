import { NavLink, Outlet } from "react-router-dom";

interface NavItem {
  to: string;
  label: string;
  short: string;
}

const links: NavItem[] = [
  { to: "/", label: "Dashboard", short: "Home" },
  { to: "/focus", label: "Focus", short: "Focus" },
  { to: "/timer", label: "Timer", short: "Timer" },
  { to: "/tasks", label: "Tasks", short: "Tasks" },
  { to: "/settings", label: "Settings", short: "Settings" },
];

export default function AppLayout() {
  return (
    <div className="mx-auto min-h-screen max-w-[1100px] px-5 pb-24 sm:px-7 sm:pb-6">
      <header className="flex items-center justify-between py-5 sm:py-6">
        <span className="font-display text-xl font-extrabold">FocusFlow</span>
        <nav aria-label="Main" className="hidden gap-6 sm:flex">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end
              className={({ isActive }) =>
                `flex min-h-11 min-w-11 items-center justify-center ${
                  isActive ? "font-bold text-text" : "text-muted"
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>
      </header>

      <main>
        <Outlet />
      </main>

      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 grid grid-cols-5 border-t border-border bg-surface pb-[env(safe-area-inset-bottom)] sm:hidden"
      >
        {links.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            end
            className={({ isActive }) =>
              `flex min-h-14 items-center justify-center border-t-2 text-[13px] ${
                isActive
                  ? "border-focus font-bold text-text"
                  : "border-transparent text-muted"
              }`
            }
          >
            {link.short}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}