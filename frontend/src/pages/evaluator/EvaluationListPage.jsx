import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ClipboardList, BarChart2 } from "lucide-react";
import RoleBasedLayout from "../../components/common/RoleBasedLayout";
import DataTable from "../../components/common/DataTable";
import StatusBadge from "../../components/common/StatusBadge";
import Button from "../../components/ui/Button";
import Alert from "../../components/ui/Alert";
import { getEvaluations } from "../../services/evaluation.service";

const formatDate = (dateStr) => {
  if (!dateStr) return "—";
  return new Date(dateStr).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
};

/**
 * EvaluationListPage — /evaluator/evaluations
 * Phase 7 — Evaluator sees their assigned evaluations.
 */
const EvaluationListPage = () => {
  const navigate = useNavigate();
  const [evaluations, setEvaluations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const load = async () => {
      try {
        const data = await getEvaluations();
        setEvaluations(Array.isArray(data) ? data : []);
      } catch (err) {
        setError(
          err.response?.data?.message || "Failed to load your evaluations.",
        );
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const pendingCount = evaluations.filter((e) => e.status === "pending").length;
  const submittedCount = evaluations.filter(
    (e) => e.status === "submitted",
  ).length;

  // DataTable columns — render(cellValue, row)
  const columns = [
    {
      key: "project",
      label: "Project",
      render: (value) => (
        <div className="min-w-0">
          <p className="font-semibold text-slate-800 text-sm truncate max-w-xs">
            {value?.title || "—"}
          </p>
          {value?.category && (
            <p className="text-xs text-slate-400 mt-0.5">{value.category}</p>
          )}
          {value?.creator && (
            <p className="text-xs text-slate-500 mt-0.5">
              by {value.creator.fullName}
            </p>
          )}
        </div>
      ),
    },
    {
      key: "rubric",
      label: "Rubric",
      render: (value) => (
        <span className="text-sm text-slate-600">{value?.name || "—"}</span>
      ),
    },
    {
      key: "status",
      label: "Status",
      render: (value) => <StatusBadge status={value} />,
    },
    {
      key: "totalScore",
      label: "Total Score",
      render: (value, row) =>
        row.status === "submitted" && value !== null && value !== undefined ? (
          <div className="flex items-center gap-1.5">
            <BarChart2
              size={14}
              className="text-indigo-500"
              aria-hidden="true"
            />
            <span className="font-bold text-indigo-700 text-sm">
              {parseFloat(value).toFixed(2)}
            </span>
          </div>
        ) : (
          <span className="text-slate-400 text-xs">—</span>
        ),
    },
    {
      key: "submittedAt",
      label: "Submitted",
      render: (value) => (
        <span className="text-xs text-slate-500">{formatDate(value)}</span>
      ),
    },
    {
      key: "id",
      label: "Action",
      render: (value, row) => (
        <Button
          size="sm"
          variant={row.status === "submitted" ? "secondary" : "primary"}
          onClick={() => navigate(`/evaluator/evaluations/${value}`)}
        >
          {row.status === "submitted" ? "View" : "Evaluate"}
        </Button>
      ),
    },
  ];

  return (
    <RoleBasedLayout>
      <div className="max-w-5xl mx-auto space-y-6">
        {/* ── Header ──────────────────────────────────────────────────── */}
        <div>
          <h1 className="text-2xl font-bold text-slate-800">My Evaluations</h1>
          <p className="text-slate-500 mt-1 text-sm">
            Projects assigned to you for rubric-based evaluation.
          </p>
        </div>

        {/* ── Summary chips ────────────────────────────────────────────── */}
        {!loading && evaluations.length > 0 && (
          <div className="flex gap-3 flex-wrap">
            <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-lg px-3 py-2 shadow-sm">
              <div className="w-2 h-2 bg-blue-500 rounded-full" />
              <span className="text-xs font-semibold text-slate-600">
                {pendingCount} Pending
              </span>
            </div>
            <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-lg px-3 py-2 shadow-sm">
              <div className="w-2 h-2 bg-emerald-500 rounded-full" />
              <span className="text-xs font-semibold text-slate-600">
                {submittedCount} Submitted
              </span>
            </div>
          </div>
        )}

        {/* ── Error ───────────────────────────────────────────────────── */}
        {error && (
          <Alert
            variant="error"
            message={error}
            onDismiss={() => setError(null)}
          />
        )}

        {/* ── Evaluations Table ────────────────────────────────────────── */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center gap-2">
            <ClipboardList
              size={16}
              className="text-slate-500"
              aria-hidden="true"
            />
            <h2 className="font-semibold text-slate-800 text-sm">
              Assigned Evaluations
            </h2>
            {!loading && (
              <span className="ml-auto text-xs text-slate-400">
                {evaluations.length} evaluation
                {evaluations.length !== 1 ? "s" : ""}
              </span>
            )}
          </div>
          <DataTable
            columns={columns}
            data={evaluations}
            loading={loading}
            emptyMessage="No evaluations assigned to you yet. Your administrator will assign projects once a rubric is active."
          />
        </div>

        {/* ── Info panel ──────────────────────────────────────────────── */}
        {!loading && evaluations.length > 0 && (
          <div className="bg-violet-50 border border-violet-200 rounded-xl p-5">
            <div className="flex items-start gap-3">
              <div className="w-7 h-7 bg-violet-100 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5">
                <ClipboardList
                  size={14}
                  className="text-violet-600"
                  aria-hidden="true"
                />
              </div>
              <div>
                <h3 className="font-semibold text-violet-800 text-sm mb-1">
                  Evaluation Guide
                </h3>
                <p className="text-violet-600 text-xs leading-relaxed">
                  Click <strong>Evaluate</strong> to open the scoring form. You
                  can save your progress multiple times before submitting. Once
                  you click <strong>Submit</strong>, your scores are locked and
                  cannot be changed.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </RoleBasedLayout>
  );
};

export default EvaluationListPage;
