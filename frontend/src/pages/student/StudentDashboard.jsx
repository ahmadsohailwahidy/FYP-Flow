import { FolderOpen, CheckSquare, MessageSquare, Award } from "lucide-react";
import RoleBasedLayout from "../../components/common/RoleBasedLayout";
import DashboardCard from "../../components/common/DashboardCard";
import { useAuth } from "../../context/AuthContext";
import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import Alert from "../../components/ui/Alert";
import { getStudentDashboardStats } from "../../services/dashboard.service";

const StudentDashboard = () => {
  const { user } = useAuth();
  const firstName = user?.fullName?.split(" ")[0] || "Student";

  const [stats, setStats] = useState({
    myProjects: 0,
    submittedProposals: 0,
    milestoneSubmissions: 0,
    pendingMilestones: 0,
    acceptedMilestones: 0,
    feedbackReceived: 0,
    myPresentationSchedule: 0,
    averageEvaluationScore: 0,
  });

  const [loadingStats, setLoadingStats] = useState(true);
  const [statsError, setStatsError] = useState("");

  useEffect(() => {
    let isMounted = true;

    const loadStats = async () => {
      try {
        setLoadingStats(true);
        setStatsError("");

        const data = await getStudentDashboardStats();

        if (isMounted) {
          setStats({
            myProjects: data?.myProjects ?? 0,
            submittedProposals: data?.submittedProposals ?? 0,
            milestoneSubmissions: data?.milestoneSubmissions ?? 0,
            pendingMilestones: data?.pendingMilestones ?? 0,
            acceptedMilestones: data?.acceptedMilestones ?? 0,
            feedbackReceived: data?.feedbackReceived ?? 0,
            myPresentationSchedule: data?.myPresentationSchedule ?? 0,
            averageEvaluationScore: data?.averageEvaluationScore ?? 0,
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

  const scoreValue = (value) => {
    if (loadingStats) return "...";
    const numberValue = Number(value || 0);
    return numberValue > 0 ? numberValue.toFixed(2) : "0";
  };

  return (
    <RoleBasedLayout>
      <div className="max-w-7xl mx-auto space-y-7">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">
            Welcome back, {firstName} 👋
          </h1>
          <p className="text-slate-500 mt-1 text-sm">
            Student Dashboard — Track your project, milestones, and supervisor
            feedback.
          </p>
        </div>

        {statsError && <Alert variant="error">{statsError}</Alert>}

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
          <DashboardCard
            title="My Project"
            value={statValue(stats.myProjects)}
            description="View and manage your FYP record"
            icon={FolderOpen}
            iconColor="bg-emerald-100 text-emerald-600"
            badge="Phase 4"
          />

          <DashboardCard
            title="Milestones"
            value={statValue(stats.milestoneSubmissions)}
            description="Your submitted milestone records"
            icon={CheckSquare}
            iconColor="bg-blue-100 text-blue-600"
            badge="Phase 6"
          />

          <DashboardCard
            title="Feedback"
            value={statValue(stats.feedbackReceived)}
            description="Comments from your supervisor"
            icon={MessageSquare}
            iconColor="bg-amber-100 text-amber-600"
            badge="Phase 6"
          />

          <DashboardCard
            title="Evaluation"
            value={scoreValue(stats.averageEvaluationScore)}
            description="Your average final evaluation score"
            icon={Award}
            iconColor="bg-violet-100 text-violet-600"
            badge="Phase 7"
          />
        </div>

        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 bg-slate-100 rounded-xl flex items-center justify-center flex-shrink-0">
              <span className="text-slate-600 text-lg">📌</span>
            </div>
            <div>
              <p className="text-sm font-medium text-slate-700 mb-1">
                Project Progress Summary
              </p>
              <p className="text-xs text-slate-500 leading-relaxed">
                You currently have{" "}
                <strong>{statValue(stats.myProjects)}</strong> project
                record(s),{" "}
                <strong>{statValue(stats.milestoneSubmissions)}</strong>{" "}
                milestone submission(s), and{" "}
                <strong>{statValue(stats.feedbackReceived)}</strong> feedback
                entry/entries.
              </p>
            </div>
          </div>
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
                  My Presentation Schedule
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  View your final defense date, time, and venue
                </p>
              </div>
            </div>
            <span className="text-indigo-500 group-hover:text-indigo-700 font-bold transition-colors">
              →
            </span>
          </Link>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
          <Link
            to="/student/project"
            className="flex items-center justify-between gap-4 group"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-emerald-100 rounded-xl flex items-center justify-center flex-shrink-0">
                <span className="text-emerald-600 text-lg">📁</span>
              </div>

              <div>
                <p className="font-semibold text-slate-800 text-sm">
                  My Project
                </p>

                <p className="text-xs text-slate-500 mt-0.5">
                  View your project, proposal, supervisor, feedback, evaluation,
                  and presentation schedule
                </p>
              </div>
            </div>

            <span className="text-emerald-500 group-hover:text-emerald-700 font-bold transition-colors">
              →
            </span>
          </Link>
        </div>

        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-5">
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 bg-emerald-100 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5">
              <span className="text-emerald-600 font-bold text-xs">P8</span>
            </div>
            <div>
              <h3 className="font-semibold text-emerald-800 text-sm mb-1">
                Phase 8 Active — Presentation Scheduling
              </h3>
              <p className="text-emerald-600 text-xs leading-relaxed">
                Your final defense presentation schedule is now available. Click{" "}
                <strong>Presentations</strong> in the sidebar to view your
                scheduled date, time, and venue. Milestone submissions remain
                available via <strong>Milestones</strong>.
              </p>
            </div>
          </div>
        </div>
      </div>
    </RoleBasedLayout>
  );
};

export default StudentDashboard;
