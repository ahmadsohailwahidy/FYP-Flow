import { useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  User,
  LogOut,
  Menu,
  X,
  GraduationCap,
  FolderOpen,
  FileText,
  CheckSquare,
  ClipboardList,
  Settings,
  Users,
  UserCheck, // Phase 7 — Evaluator Assignment icon
  Calendar,
  Globe2,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { ROLE_LABELS, ROLE_COLORS } from "../../utils/roleRedirect";

/**
 * NAV_CONFIG — Phase 4 update.
 *
 * Changes from Phase 3:
 *   Admin:      "Milestone Setup" → now ACTIVE at /admin/milestones
 *   Student:    "Milestones" → now ACTIVE at /student/milestones
 *   Student:    "Feedback" removed (feedback is shown on the milestones page)
 *   Supervisor: "Milestones" → now ACTIVE at /supervisor/milestones
 *   Supervisor: "My Students" and "Proposals" remain future placeholders
 *
 * Items that remain comingSoon are correct — they are not implemented in Phase 4.
 */
// ─────────────────────────────────────────────────────────────
// REPLACE only this NAV_CONFIG object.
// The rest of RoleBasedLayout.jsx is UNCHANGED.
// ─────────────────────────────────────────────────────────────
const NAV_CONFIG = {
  admin: [
    { label: "Dashboard", path: "/admin/dashboard", icon: LayoutDashboard },
    { label: "Profile", path: "/profile", icon: User },
    // User Management — planned for a later phase
    {
      label: "User Management",
      path: "/admin/users",
      icon: Users,
    },
    // Supervisor Assignment — active since Phase 5
    {
      label: "Supervisor Assignment",
      path: "/admin/assignments",
      icon: Settings,
    },
    // Milestone Setup — active since Phase 6
    {
      label: "Milestone Setup",
      path: "/admin/milestones",
      icon: CheckSquare,
    },
    // Rubric Management — active since Phase 7
    {
      label: "Rubric Management",
      path: "/admin/rubrics",
      icon: ClipboardList,
    },
    // Evaluator Assignment — active since Phase 7
    {
      label: "Evaluator Assignment",
      path: "/admin/evaluator-assignment",
      icon: UserCheck,
    },
    // Presentations — ACTIVE in Phase 8
    {
      label: "Presentations",
      path: "/admin/presentations",
      icon: Calendar,
    },
  ],
  student: [
    { label: "Dashboard", path: "/student/dashboard", icon: LayoutDashboard },
    { label: "Profile", path: "/profile", icon: User },
    // My Project full UI — planned for a later phase
    {
      label: "My Project",
      path: "/student/project",
      icon: FolderOpen,
    },
    {
      label: "Project Portal",
      path: "/student/portal",
      icon: Globe2,
    },
    // Milestones — active since Phase 6
    {
      label: "Milestones",
      path: "/student/milestones",
      icon: CheckSquare,
    },
    // Presentations — ACTIVE in Phase 8
    {
      label: "Presentations",
      path: "/presentations",
      icon: Calendar,
    },
  ],
  supervisor: [
    {
      label: "Dashboard",
      path: "/supervisor/dashboard",
      icon: LayoutDashboard,
    },
    { label: "Profile", path: "/profile", icon: User },
    // My Projects — active since Phase 5
    {
      label: "My Projects",
      path: "/supervisor/projects",
      icon: FolderOpen,
    },
    // Milestones — active since Phase 6
    {
      label: "Milestones",
      path: "/supervisor/milestones",
      icon: CheckSquare,
    },
    // Presentations — ACTIVE in Phase 8
    {
      label: "Presentations",
      path: "/presentations",
      icon: Calendar,
    },
    // Proposals and Students — future phases
    {
      label: "Proposals",
      path: "/supervisor/proposals",
      icon: FileText,
    },
    {
      label: "My Students",
      path: "/supervisor/students",
      icon: Users,
    },
  ],
  evaluator: [
    {
      label: "Dashboard",
      path: "/evaluator/dashboard",
      icon: LayoutDashboard,
    },
    { label: "Profile", path: "/profile", icon: User },
    // Evaluations — active since Phase 7
    {
      label: "Evaluations",
      path: "/evaluator/evaluations",
      icon: ClipboardList,
    },
    // Presentations — ACTIVE in Phase 8
    {
      label: "Presentations",
      path: "/presentations",
      icon: Calendar,
    },
  ],
};

/**
 * RoleBasedLayout — the main authenticated application shell.
 *
 * Desktop: fixed left sidebar (w-64) + scrollable main content area.
 * Mobile:  topbar with hamburger button + slide-in sidebar overlay.
 *
 * @param {React.ReactNode} children - The page content area
 */
const RoleBasedLayout = ({ children }) => {
  const { user, logoutUser } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();

  const navItems = NAV_CONFIG[user?.role] || [];
  const roleLabel = ROLE_LABELS[user?.role] || user?.role || "User";
  const roleColor =
    ROLE_COLORS[user?.role] || "bg-slate-100 text-slate-600 border-slate-200";
  const userInitial = user?.fullName?.charAt(0)?.toUpperCase() || "U";

  const isNavItemActive = (item) => {
    const pathname = location.pathname;

    if (!item.path) return false;

    // Student Milestones dynamic route:
    // /student/project/:id/milestones
    if (user?.role === "student" && item.label === "Milestones") {
      return (
        pathname === "/student/milestones" ||
        /^\/student\/project\/[^/]+\/milestones/.test(pathname)
      );
    }

    // My Project should be active only on /student/project,
    // not on /student/project/:id/milestones
    if (user?.role === "student" && item.label === "My Project") {
      return pathname === "/student/project";
    }

    return pathname === item.path || pathname.startsWith(`${item.path}/`);
  };
  // Build the sidebar JSX once and reuse it in both desktop and mobile sidebars
  const sidebarContent = (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Brand header */}
      <div className="px-4 py-5 border-b border-slate-700 flex-shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-indigo-500 rounded-xl flex items-center justify-center flex-shrink-0">
            <GraduationCap
              size={19}
              className="text-white"
              aria-hidden="true"
            />
          </div>
          <div>
            <h1 className="text-white font-bold text-sm leading-tight">
              FYP Management
            </h1>
            <p className="text-slate-400 text-xs">System</p>
          </div>
        </div>
      </div>

      {/* Role badge */}
      <div className="px-4 py-3 border-b border-slate-700 flex-shrink-0">
        <span
          className={`inline-flex text-xs font-semibold px-2.5 py-1 rounded-full border ${roleColor}`}
        >
          {roleLabel}
        </span>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 overflow-y-auto">
        <ul className="space-y-0.5">
          {navItems.map((item) => {
            const Icon = item.icon;

            // Disabled placeholder for future phases
            if (item.comingSoon) {
              return (
                <li key={item.label}>
                  <span className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-slate-500 cursor-not-allowed select-none">
                    <Icon
                      size={16}
                      className="flex-shrink-0"
                      aria-hidden="true"
                    />
                    <span className="text-sm flex-1 truncate">
                      {item.label}
                    </span>
                    <span className="text-xs bg-slate-700 text-slate-400 px-1.5 py-0.5 rounded flex-shrink-0">
                      P{item.phase}
                    </span>
                  </span>
                </li>
              );
            }

            // Active navigation link
            return (
              <li key={item.label}>
                <NavLink
                  to={item.path}
                  onClick={() => setSidebarOpen(false)}
                  className={() => {
                    const isActive = isNavItemActive(item);

                    return [
                      "flex items-center gap-3 px-3 py-2.5 rounded-lg",
                      "transition-colors duration-150 text-sm",
                      isActive
                        ? "bg-indigo-600 text-white font-medium"
                        : "text-slate-300 hover:bg-slate-700 hover:text-white",
                    ].join(" ");
                  }}
                >
                  <Icon
                    size={16}
                    className="flex-shrink-0"
                    aria-hidden="true"
                  />
                  <span className="truncate">{item.label}</span>
                </NavLink>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* User section + logout */}
      <div className="px-4 py-4 border-t border-slate-700 flex-shrink-0">
        {/* User info */}
        <div className="flex items-center gap-3 mb-3 min-w-0">
          <div className="w-9 h-9 bg-indigo-500 rounded-full flex items-center justify-center flex-shrink-0">
            <span className="text-white font-bold text-sm">{userInitial}</span>
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-white text-sm font-medium truncate">
              {user?.fullName}
            </p>
            <p className="text-slate-400 text-xs truncate">{user?.email}</p>
          </div>
        </div>

        {/* Logout button */}
        <button
          onClick={logoutUser}
          className={
            "w-full flex items-center gap-2.5 px-3 py-2 rounded-lg " +
            "text-slate-300 hover:bg-rose-600 hover:text-white " +
            "transition-colors duration-150 text-sm"
          }
        >
          <LogOut size={15} aria-hidden="true" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* ── Desktop Sidebar (always visible ≥ lg) ─────────── */}
      <aside className="hidden lg:flex flex-col w-64 bg-slate-800 fixed inset-y-0 left-0 z-30">
        {sidebarContent}
      </aside>

      {/* ── Mobile: backdrop overlay ────────────────────────── */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* ── Mobile: slide-in sidebar ────────────────────────── */}
      <aside
        className={[
          "fixed inset-y-0 left-0 z-50 w-64 bg-slate-800 flex flex-col",
          "transform transition-transform duration-300 ease-in-out lg:hidden",
          sidebarOpen ? "translate-x-0" : "-translate-x-full",
        ].join(" ")}
        aria-label="Navigation sidebar"
      >
        {/* Close button (mobile only) */}
        <button
          onClick={() => setSidebarOpen(false)}
          className="absolute top-3 right-3 p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-700 transition-colors z-10"
          aria-label="Close navigation"
        >
          <X size={18} />
        </button>
        {sidebarContent}
      </aside>

      {/* ── Main content area ──────────────────────────────── */}
      <div className="flex-1 flex flex-col lg:ml-64 min-w-0">
        {/* Mobile topbar */}
        <header className="lg:hidden sticky top-0 z-20 bg-white border-b border-slate-200 px-4 py-3 flex items-center gap-3 shadow-sm flex-shrink-0">
          <button
            onClick={() => setSidebarOpen(true)}
            className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 transition-colors"
            aria-label="Open navigation"
          >
            <Menu size={22} />
          </button>

          {/* Brand */}
          <div className="flex items-center gap-2">
            <GraduationCap
              size={18}
              className="text-indigo-600"
              aria-hidden="true"
            />
            <span className="font-bold text-slate-800 text-sm">
              FYP Management
            </span>
          </div>

          {/* Role badge on mobile topbar */}
          <div className="ml-auto">
            <span
              className={`text-xs font-semibold px-2 py-0.5 rounded-full border ${roleColor}`}
            >
              {roleLabel}
            </span>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 min-w-0">{children}</main>
      </div>
    </div>
  );
};

export default RoleBasedLayout;
