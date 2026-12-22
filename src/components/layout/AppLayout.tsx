import { Link, NavLink, Outlet } from "react-router-dom";

const links = [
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
        <Link to="/" className="font-display text-xl font-extrabold">
          FocusFlow
        </Link>

        <nav aria-label="Primary" className="hidden gap-6 sm:flex">
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.to === "/"}
              className={({ isActive }) =>
                `flex min-h-11 items-center ${
                  isActive ? "font-bold text-text" : "text-muted hover:text-text"
                }`
              }
            >
              {l.label}
            </NavLink>
          ))}
        </nav>
      </header>

      <main>
        <Outlet />
      </main>

      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-border bg-surface pb-[env(safe-area-inset-bottom)] sm:hidden"
      >
        {links.map((l) => (
          <NavLink
            key={l.to}
            to={l.to}
            end={l.to === "/"}
            className={({ isActive }) =>
              `flex min-h-14 items-center justify-center border-t-2 text-[13px] ${
                isActive
                  ? "border-focus font-bold text-text"
                  : "border-transparent text-muted"
              }`
            }
          >
            {l.short}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}