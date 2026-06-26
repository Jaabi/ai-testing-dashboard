import { NavLink } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";

const links = [
  { to: "/", label: "Dashboard" },
  { to: "/tests", label: "Tests" },
  { to: "/upload", label: "Upload" },
  { to: "/chat", label: "Chat" },
  { to: "/reports", label: "Reports" },
];

export function Sidebar() {
  const { user, logout } = useAuth();

  return (
    <aside className="w-64 shrink-0 border-r border-slate-800 bg-slate-900 p-6">
      <div className="mb-8">
        <p className="text-xs uppercase tracking-widest text-cyan-400">AI Testing</p>
        <h1 className="text-xl font-semibold">Dashboard</h1>
        {user && <p className="mt-2 text-sm text-slate-400">{user.email}</p>}
      </div>
      <nav className="space-y-2">
        {links.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            end={link.to === "/"}
            className={({ isActive }) =>
              `block rounded-lg px-3 py-2 text-sm ${
                isActive ? "bg-cyan-500/20 text-cyan-300" : "text-slate-300 hover:bg-slate-800"
              }`
            }
          >
            {link.label}
          </NavLink>
        ))}
      </nav>
      <button
        onClick={logout}
        className="mt-8 w-full rounded-lg border border-slate-700 px-3 py-2 text-sm text-slate-300 hover:bg-slate-800"
      >
        Log out
      </button>
    </aside>
  );
}
