import { Users, FileText, CheckSquare, MessageSquare } from "lucide-react";
import RoleBasedLayout from "../../components/common/RoleBasedLayout";
import DashboardCard from "../../components/common/DashboardCard";
import { useAuth } from "../../context/AuthContext";
import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import Alert from "../../components/ui/Alert";
import { getSupervisorDashboardStats } from "../../services/dashboard.service";

const SupervisorDashboard = () => {
  const { user } = useAuth();
  const firstName = user?.fullName?.split(" ")[0] || "Supervisor";

  const [stats, setStats] = useState({
    assignedProjects: 0,
    pendingProposals: 0,
    pendingMilestoneReviews: 0,
    feedbackGiven: 0,
    assignedProjectPresentations: 0,
  });

  const [loadingStats, setLoadingStats] = useState(true);
  const [statsError, setStatsError] = useState("");

  useEffect(() => {
    let isMounted = true;

    const loadStats = async () => {
      try {
        setLoadingStats(true);
        setStatsError("");

        const data = await getSupervisorDashboardStats();

        if (isMounted) {
          setStats({
            assignedProjects: data?.assignedProjects ?? 0,
            pendingProposals: data?.pendingProposals ?? 0,
            pendingMilestoneReviews: data?.pendingMilestoneReviews ?? 0,
            feedbackGiven: data?.feedbackGiven ?? 0,
            assignedProjectPresentations:
              data?.assignedProjectPresentations ?? 0,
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
        <div>
          <h1 className="text-2xl font-bold text-slate-800">
            Welcome back, {firstName} 👋
          </h1>
          <p className="text-slate-500 mt-1 text-sm">
            Supervisor Dashboard — Review proposals, monitor student progress,
            and provide feedback.
          </p>
        </div>

        {statsError && <Alert variant="error">{statsError}</Alert>}

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
          <DashboardCard
            title="Assigned Projects"
            value={statValue(stats.assignedProjects)}
            description="Projects you are currently supervising"
            icon={Users}
            iconColor="bg-blue-100 text-blue-600"
            badge="Phase 5"
          />

          <DashboardCard
            title="Pending Proposals"
            value={statValue(stats.pendingProposals)}
            description="Proposals awaiting your review decision"
            icon={FileText}
            iconColor="bg-amber-100 text-amber-600"
            badge="Phase 4"
          />

          <DashboardCard
            title="Milestone Reviews"
            value={statValue(stats.pendingMilestoneReviews)}
            description="Milestone submissions to review"
            icon={CheckSquare}
            iconColor="bg-emerald-100 text-emerald-600"
            badge="Phase 6"
          />

          <DashboardCard
            title="Feedback Submitted"
            value={statValue(stats.feedbackGiven)}
            description="Total feedback entries you have posted"
            icon={MessageSquare}
            iconColor="bg-violet-100 text-violet-600"
            badge="Phase 6"
          />
        </div>

        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
          <Link
            to="/presentations"
            className="flex items-center justify-between gap-4 group"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-indigo-100 rounded-xl flex items-center justify-center flex-shrink-0">
                <span className="text-indigo-600 text-lg">📅</span>
              </div>
              <div>
                <p className="font-semibold text-slate-800 text-sm">
                  Presentation Schedules
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  View final defense schedules for your assigned projects
                </p>
              </div>
            </div>
            <span className="text-indigo-500 group-hover:text-indigo-700 font-bold transition-colors">
              →
            </span>
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Link
            to="/supervisor/proposals"
            className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 flex items-center justify-between hover:bg-slate-50 transition-colors group"
          >
            <div>
              <p className="font-semibold text-slate-800 text-sm">
                Review Proposals
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                Approve, reject, or request revisions
              </p>
            </div>
            <span className="text-indigo-500 group-hover:text-indigo-700 font-bold">
              →
            </span>
          </Link>

          <Link
            to="/supervisor/students"
            className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 flex items-center justify-between hover:bg-slate-50 transition-colors group"
          >
            <div>
              <p className="font-semibold text-slate-800 text-sm">
                My Students
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                View students and project progress
              </p>
            </div>
            <span className="text-indigo-500 group-hover:text-indigo-700 font-bold">
              →
            </span>
          </Link>
        </div>

        <div className="bg-blue-50 border border-blue-200 rounded-xl p-5">
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5">
              <span className="text-blue-600 font-bold text-xs">P8</span>
            </div>
            <div>
              <h3 className="font-semibold text-blue-800 text-sm mb-1">
                Phase 8 Active — Presentation Scheduling
              </h3>
              <p className="text-blue-600 text-xs leading-relaxed">
                Final defense presentation schedules for your assigned projects
                are now viewable. Click <strong>Presentations</strong> in the
                sidebar. Review milestone submissions via{" "}
                <strong>Milestones</strong> and view your projects via{" "}
                <strong>My Projects</strong>.
              </p>
            </div>
          </div>
        </div>
      </div>
    </RoleBasedLayout>
  );
};

export default SupervisorDashboard;
