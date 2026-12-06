import {
  Users,
  FolderOpen,
  Calendar,
  BarChart2,
  Settings,
  FileText,
} from "lucide-react";
import RoleBasedLayout from "../../components/common/RoleBasedLayout";
import { Link } from "react-router-dom";
import DashboardCard from "../../components/common/DashboardCard";
import { useAuth } from "../../context/AuthContext";

import { useEffect, useState } from "react";
import Alert from "../../components/ui/Alert";
import { getAdminDashboardStats } from "../../services/dashboard.service";

const AdminDashboard = () => {
  const { user } = useAuth();
  const firstName = user?.fullName?.split(" ")[0] || "Admin";

  const [stats, setStats] = useState({
    totalUsers: 0,
    totalStudents: 0,
    totalSupervisors: 0,
    totalEvaluators: 0,
    totalProjects: 0,
    activeProjects: 0,
    totalMilestoneSubmissions: 0,
    totalEvaluations: 0,
    submittedEvaluations: 0,
    totalPresentations: 0,
    publishedPresentations: 0,
    draftPresentations: 0,
    cancelledPresentations: 0,
  });

  const [loadingStats, setLoadingStats] = useState(true);
  const [statsError, setStatsError] = useState("");

  useEffect(() => {
    let isMounted = true;

    const loadStats = async () => {
      try {
        setLoadingStats(true);
        setStatsError("");

        const data = await getAdminDashboardStats();

        if (isMounted) {
          setStats({
            totalUsers: data?.totalUsers ?? 0,
            totalStudents: data?.totalStudents ?? 0,
            totalSupervisors: data?.totalSupervisors ?? 0,
            totalEvaluators: data?.totalEvaluators ?? 0,
            totalProjects: data?.totalProjects ?? 0,
            activeProjects: data?.activeProjects ?? 0,
            totalMilestoneSubmissions: data?.totalMilestoneSubmissions ?? 0,
            totalEvaluations: data?.totalEvaluations ?? 0,
            submittedEvaluations: data?.submittedEvaluations ?? 0,
            totalPresentations: data?.totalPresentations ?? 0,
            publishedPresentations: data?.publishedPresentations ?? 0,
            draftPresentations: data?.draftPresentations ?? 0,
            cancelledPresentations: data?.cancelledPresentations ?? 0,
          });
        }
      } catch (error) {
        if (isMounted) {
          setStatsError(
            error?.response?.data?.message ||
              "Failed to load dashboard statistics.",
          );
        }
      } finally {
        if (isMounted) {
          setLoadingStats(false);
        }
      }
    };

    loadStats();

    return () => {
      isMounted = false;
    };
  }, []);

  const statValue = (value) => {
    if (loadingStats) return "...";
    return value ?? 0;
  };

  return (
    <RoleBasedLayout>
      <div className="max-w-7xl mx-auto space-y-7">
        {/* Page header */}
        <div>
          <h1 className="text-2xl font-bold text-slate-800">
            Welcome back, {firstName} 👋
          </h1>
          <p className="text-slate-500 mt-1 text-sm">
            Administrator Dashboard — Manage users, projects, evaluations, and
            system settings.
          </p>
        </div>

        {statsError && <Alert variant="error">{statsError}</Alert>}

        {/* Metric cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
          <DashboardCard
            title="Total Users"
            value={statValue(stats.totalUsers)}
            description="Students, supervisors, and evaluators"
            icon={Users}
            iconColor="bg-blue-100 text-blue-600"
            badge="Phase 4"
            comingSoon
          />
          <DashboardCard
            title="Active Projects"
            value={statValue(stats.activeProjects)}
            description="Projects currently in progress"
            icon={FolderOpen}
            iconColor="bg-emerald-100 text-emerald-600"
            badge="Phase 4"
            comingSoon
          />
          <DashboardCard
            title="Presentations"
            value={statValue(stats.totalPresentations)}
            description="Scheduled defense presentations"
            icon={Calendar}
            iconColor="bg-violet-100 text-violet-600"
            badge="Phase 8"
            comingSoon
          />
          <DashboardCard
            title="Evaluations"
            value={statValue(stats.submittedEvaluations)}
            description="Completed rubric evaluations"
            icon={BarChart2}
            iconColor="bg-amber-100 text-amber-600"
            badge="Phase 7"
            comingSoon
          />
        </div>

        {/* Info panels */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Quick actions */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
            <div className="flex items-center gap-2 mb-4">
              <Settings
                size={17}
                className="text-indigo-600"
                aria-hidden="true"
              />
              <h2 className="font-semibold text-slate-800 text-sm">
                Quick Actions
              </h2>
            </div>
            <ul className="space-y-2">
              {[
                {
                  label: "Configure Milestone Templates",
                  link: "/admin/milestones",
                },
                {
                  label: "Assign Supervisors to Projects",
                  link: "/admin/assignments",
                },
                {
                  label: "Manage Evaluation Rubrics",
                  link: "/admin/rubrics",
                },
                {
                  label: "Assign Evaluators to Projects",
                  link: "/admin/evaluator-assignment",
                },
                {
                  label: "Schedule Final Defense Presentations",
                  link: "/admin/presentations",
                },
                { label: "User Management", 
                  link: "/admin/users",
                 },
              ].map((item) => (
                <li
                  key={item.label}
                  className="flex items-center justify-between px-3 py-2.5 bg-slate-50 rounded-lg"
                >
                  {item.link ? (
                    <Link
                      to={item.link}
                      className="text-sm text-indigo-600 font-medium hover:underline"
                    >
                      {item.label}
                    </Link>
                  ) : (
                    <span className="text-sm text-slate-600">{item.label}</span>
                  )}
                  {item.phase && (
                    <span className="text-xs bg-slate-200 text-slate-500 px-2 py-0.5 rounded">
                      {item.phase}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </div>

          {/* Account info */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
            <div className="flex items-center gap-2 mb-4">
              <FileText
                size={17}
                className="text-indigo-600"
                aria-hidden="true"
              />
              <h2 className="font-semibold text-slate-800 text-sm">
                Your Account
              </h2>
            </div>
            <dl className="space-y-3">
              {[
                { label: "Full Name", value: user?.fullName },
                { label: "Email", value: user?.email },
                { label: "Role", value: "Administrator" },
                {
                  label: "Status",
                  value: user?.status
                    ? user.status.charAt(0).toUpperCase() + user.status.slice(1)
                    : "—",
                },
                { label: "Department", value: user?.department || "—" },
                { label: "Staff Number", value: user?.staffNumber || "—" },
              ].map((item) => (
                <div
                  key={item.label}
                  className="flex items-center justify-between gap-4"
                >
                  <dt className="text-xs text-slate-500 flex-shrink-0">
                    {item.label}
                  </dt>
                  <dd className="text-sm font-medium text-slate-800 text-right truncate">
                    {item.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>

        {/* Phase notice */}
        {/* Phase notice */}
        <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-5">
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 bg-indigo-100 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5">
              <span className="text-indigo-600 font-bold text-xs">P8</span>
            </div>
            <div>
              <h3 className="font-semibold text-indigo-800 text-sm mb-1">
                Phase 8 Active — Presentation Scheduling
              </h3>
              <p className="text-indigo-600 text-xs leading-relaxed">
                Final defense presentation scheduling is now available. Use{" "}
                <strong>Presentations</strong> in the sidebar to create and
                manage schedules. Schedules are saved as drafts first and
                published when ready. All previous features — supervisor
                assignment, milestone setup, rubric management, and evaluator
                assignment — remain fully available.
              </p>
            </div>
          </div>
        </div>
      </div>
    </RoleBasedLayout>
  );
};

export default AdminDashboard;
