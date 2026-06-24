import {
  BarChart3,
  Building2,
  CalendarDays,
  FileDown,
  FolderKanban,
  History,
  LayoutDashboard,
  LogOut,
  UploadCloud,
  Users,
} from "lucide-react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

const navItems = [
  { label: "Upload", icon: UploadCloud, to: "/upload", needsUpload: false },
  { label: "History", icon: History, to: "/history", needsUpload: false },
  { label: "Dashboard", icon: LayoutDashboard, to: "/dashboard", needsUpload: true },
  { label: "Projects", icon: FolderKanban, to: "/projects", needsUpload: true },
  { label: "Resources", icon: Users, to: "/resources", needsUpload: true },
  { label: "Accounts", icon: Building2, to: "/accounts", needsUpload: true },
  { label: "Monthly", icon: CalendarDays, to: "/monthly", needsUpload: true },
  { label: "Quarterly", icon: BarChart3, to: "/quarterly", needsUpload: true },
  { label: "Export", icon: FileDown, to: "/export", needsUpload: true },
];

function navTarget(item, uploadId) {
  return item.needsUpload && uploadId ? `${item.to}/${uploadId}` : item.to;
}

export default function AppLayout() {
  const { user, signOut } = useAuth();
  const location = useLocation();
  const uploadId = localStorage.getItem("pad_current_upload");

  return (
    <div className="min-h-screen bg-mist text-ink shell-grid">
      <aside className="border-r border-line bg-white px-4 py-5 max-[900px]:border-b max-[900px]:border-r-0">
        <div className="mb-6 px-2">
          <div className="text-lg font-semibold">Project Analytics</div>
          <div className="text-sm text-slate-500">Excel dashboard workspace</div>
        </div>
        <nav className="grid gap-1 max-[900px]:grid-cols-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.label}
                to={navTarget(item, uploadId)}
                className={({ isActive }) =>
                  [
                    "flex min-h-11 items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition",
                    isActive || location.pathname.startsWith(item.to)
                      ? "bg-slate-900 text-white"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-950",
                  ].join(" ")
                }
              >
                <Icon size={18} aria-hidden="true" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </aside>
      <main className="min-w-0">
        <header className="flex min-h-16 items-center justify-between border-b border-line bg-white px-6">
          <div>
            <div className="text-sm font-medium text-slate-500">Active upload</div>
            <div className="max-w-[56vw] truncate text-sm text-slate-900">{uploadId || "None selected"}</div>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <div className="text-sm font-semibold">{user?.name || user?.email}</div>
              <div className="text-xs text-slate-500">{user?.email}</div>
            </div>
            <button
              type="button"
              className="focus-ring inline-flex h-10 w-10 items-center justify-center rounded-md border border-line bg-white text-slate-600 hover:bg-slate-50"
              onClick={signOut}
              title="Sign out"
            >
              <LogOut size={18} />
            </button>
          </div>
        </header>
        <div className="px-6 py-5">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
