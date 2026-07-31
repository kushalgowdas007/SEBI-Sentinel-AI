import { NavLink } from "react-router-dom";
import {
  BarChart3,
  FileText,
  Gauge,
  Link2,
  LogIn,
  Mail,
  Menu,
  Settings,
  Shield,
  Upload,
  X,
} from "lucide-react";
import { useState } from "react";

const navItems = [
  { to: "/dashboard", label: "Dashboard", icon: Gauge },
  { to: "/upload", label: "Upload", icon: Upload },
  { to: "/image-scanner", label: "Image Scanner", icon: Upload },
  { to: "/url-scanner", label: "URL Scanner", icon: Link2 },
  { to: "/email-scanner", label: "Email Scanner", icon: Mail },
  { to: "/reports", label: "Reports", icon: FileText },
  { to: "/analytics", label: "Analytics", icon: BarChart3 },
  { to: "/settings", label: "Settings", icon: Settings },
];

export function AppShell({ children }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#090d14] text-slate-100">
      <div className="dashboard-grid-bg min-h-screen lg:grid lg:grid-cols-[280px_1fr]">
        <aside
          className={`fixed inset-y-0 left-0 z-40 w-72 border-r border-white/10 bg-[#0b1220]/95 p-4 backdrop-blur-xl transition-transform duration-300 lg:sticky lg:top-0 lg:translate-x-0 ${
            open ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div className="flex items-center justify-between">
            <NavLink to="/dashboard" className="flex items-center gap-3" onClick={() => setOpen(false)}>
              <span className="flex h-11 w-11 items-center justify-center rounded-lg border border-sky-300/30 bg-sky-400/10 shadow-glow">
                <Shield className="h-6 w-6 text-sky-200" aria-hidden="true" />
              </span>
              <span>
                <span className="block text-sm font-semibold text-white">SEBI Sentinel AI</span>
                <span className="text-xs text-slate-500">Security operations</span>
              </span>
            </NavLink>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white lg:hidden"
              aria-label="Close navigation"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <nav className="mt-8 space-y-1">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setOpen(false)}
                className="group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-400 transition hover:bg-white/[0.08] hover:text-white"
                activeClassName="bg-sky-400/[0.12] text-sky-100"
              >
                <item.icon className="h-5 w-5 text-slate-500 transition group-hover:text-sky-300" aria-hidden="true" />
                {item.label}
              </NavLink>
            ))}
          </nav>

          <NavLink
            to="/login"
            onClick={() => setOpen(false)}
            className="absolute inset-x-4 bottom-4 flex items-center gap-3 rounded-lg border border-white/10 bg-white/[0.045] px-3 py-3 text-sm font-medium text-slate-300 transition hover:bg-white/[0.08] hover:text-white"
          >
            <LogIn className="h-5 w-5 text-sky-300" aria-hidden="true" />
            Analyst login
          </NavLink>
        </aside>

        {open ? (
          <button
            type="button"
            className="fixed inset-0 z-30 bg-black/60 lg:hidden"
            onClick={() => setOpen(false)}
            aria-label="Close navigation overlay"
          />
        ) : null}

        <div className="min-w-0">
          <header className="sticky top-0 z-20 border-b border-white/10 bg-[#090d14]/80 backdrop-blur-xl lg:hidden">
            <div className="flex items-center justify-between px-4 py-3">
              <button
                type="button"
                onClick={() => setOpen(true)}
                className="rounded-lg border border-white/10 bg-white/5 p-2 text-slate-200"
                aria-label="Open navigation"
              >
                <Menu className="h-5 w-5" aria-hidden="true" />
              </button>
              <span className="text-sm font-semibold text-white">SEBI Sentinel AI</span>
              <span className="h-9 w-9" />
            </div>
          </header>
          <main className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-5 sm:px-6 lg:px-8">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
