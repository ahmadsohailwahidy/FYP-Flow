import { ClipboardList, CheckCircle2, Clock, BarChart2 } from "lucide-react";
import RoleBasedLayout from "../../components/common/RoleBasedLayout";
import DashboardCard from "../../components/common/DashboardCard";
import { useAuth } from "../../context/AuthContext";
import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import Alert from "../../components/ui/Alert";
import { getEvaluatorDashboardStats } from "../../services/dashboard.service";

const EvaluatorDashboard = () => {
  const { user } = useAuth();
  const firstName = user?.fullName?.split(" ")[0] || "Evaluator";

  const [stats, setStats] = useState({
    assignedEvaluations: 0,
    submittedEvaluations: 0,
    pendingEvaluations: 0,
    averageScore: 0,
    publishedPresentations: 0,
  });

  const [loadingStats, setLoadingStats] = useState(true);
  const [statsError, setStatsError] = useState("");

  useEffect(() => {
    let isMounted = true;

    const loadStats = async () => {
      try {
        setLoadingStats(true);
        setStatsError("");

        const data = await getEvaluatorDashboardStats();

        if (isMounted) {
          setStats({
            assignedEvaluations: data?.assignedEvaluations ?? 0,
            submittedEvaluations: data?.submittedEvaluations ?? 0,
            pendingEvaluations: data?.pendingEvaluations ?? 0,
            averageScore: data?.averageScore ?? 0,
            publishedPresentations: data?.publishedPresentations ?? 0,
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
            Evaluator Dashboard — Score assigned projects using structured
            rubric criteria.
          </p>
        </div>

        {statsError && <Alert variant="error">{statsError}</Alert>}

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
          <DashboardCard
            title="Assigned Projects"
            value={statValue(stats.assignedEvaluations)}
            description="Projects assigned for your evaluation"
            icon={ClipboardList}
            iconColor="bg-violet-100 text-violet-600"
            badge="Phase 7"
          />

          <DashboardCard
            title="Completed"
            value={statValue(stats.submittedEvaluations)}
            description="Evaluations you have submitted"
            icon={CheckCircle2}
            iconColor="bg-emerald-100 text-emerald-600"
            badge="Phase 7"
          />

          <DashboardCard
            title="Pending"
            value={statValue(stats.pendingEvaluations)}
            description="Evaluations not yet submitted"
            icon={Clock}
            iconColor="bg-amber-100 text-amber-600"
            badge="Phase 7"
          />

          <DashboardCard
            title="Average Score"
            value={scoreValue(stats.averageScore)}
            description="Your average weighted score"
            icon={BarChart2}
            iconColor="bg-blue-100 text-blue-600"
            badge="Phase 7"
          />
        </div>

        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
          <div className="flex items-center gap-2 mb-4">
            <ClipboardList
              size={17}
              className="text-violet-600"
              aria-hidden="true"
            />
            <h2 className="font-semibold text-slate-800 text-sm">
              Quick Access
            </h2>
          </div>

          <Link
            to="/evaluator/evaluations"
            className="flex items-center justify-between px-4 py-3.5 bg-violet-50 border border-violet-200 rounded-xl hover:bg-violet-100 transition-colors group"
          >
            <div>
              <p className="font-semibold text-violet-800 text-sm">
                My Evaluations
              </p>
              <p className="text-xs text-violet-600 mt-0.5">
                View assigned projects and submit scores
              </p>
            </div>
            <span className="text-violet-500 group-hover:text-violet-700 transition-colors text-sm font-bold">
              →
            </span>
          </Link>

          <Link
            to="/presentations"
            className="flex items-center justify-between px-4 py-3.5 bg-indigo-50 border border-indigo-200 rounded-xl hover:bg-indigo-100 transition-colors group mt-3"
          >
            <div>
              <p className="font-semibold text-indigo-800 text-sm">
                Presentation Schedules
              </p>
              <p className="text-xs text-indigo-600 mt-0.5">
                View published final defense presentations
              </p>
            </div>
            <span className="text-indigo-500 group-hover:text-indigo-700 transition-colors text-sm font-bold">
              →
            </span>
          </Link>
        </div>

        <div className="bg-violet-50 border border-violet-200 rounded-xl p-5">
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 bg-violet-100 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5">
              <span className="text-violet-600 font-bold text-xs">P8</span>
            </div>
            <div>
              <h3 className="font-semibold text-violet-800 text-sm mb-1">
                Phase 8 Active — Presentation Scheduling
              </h3>
              <p className="text-violet-600 text-xs leading-relaxed">
                Final defense presentation schedules are now visible. Click{" "}
                <strong>Presentations</strong> in the sidebar to view all
                published schedules. Your evaluation assignments remain
                available via <strong>Evaluations</strong>.
              </p>
            </div>
          </div>
        </div>
      </div>
    </RoleBasedLayout>
  );
};

export default EvaluatorDashboard;
