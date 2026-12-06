import { useState, useEffect, useCallback } from "react";
import { Users, Search, ChevronDown, Info, ClipboardList } from "lucide-react";
import RoleBasedLayout from "../../components/common/RoleBasedLayout";
import DataTable from "../../components/common/DataTable";
import StatusBadge from "../../components/common/StatusBadge";
import Button from "../../components/ui/Button";
import Alert from "../../components/ui/Alert";
import { getProjects } from "../../services/project.service";
import {
  getActiveEvaluators,
  assignEvaluator,
  getEvaluations,
} from "../../services/evaluation.service";

/**
 * EvaluatorAssignmentPage — /admin/evaluator-assignment
 * Phase 7 — Admin assigns active evaluators to projects.
 */
const EvaluatorAssignmentPage = () => {
  const [projects, setProjects] = useState([]);
  const [evaluators, setEvaluators] = useState([]);
  const [evaluations, setEvaluations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");

  // Modal state
  const [modal, setModal] = useState({
    open: false,
    project: null,
    selectedEvaluatorId: "",
    assigning: false,
    error: null,
  });

  // ── Load data in parallel ─────────────────────────────────────────────
  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const [projectsData, evaluatorsData, evaluationsData] = await Promise.all(
        [
          getProjects(),
          getActiveEvaluators(),
          getEvaluations(), // admin gets all evaluations
        ],
      );
      setProjects(Array.isArray(projectsData) ? projectsData : []);
      setEvaluators(Array.isArray(evaluatorsData) ? evaluatorsData : []);
      setEvaluations(Array.isArray(evaluationsData) ? evaluationsData : []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Failed to load data. Please refresh the page.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Build evaluations map: projectId → array of evaluations
  const evaluationsByProject = evaluations.reduce((acc, ev) => {
    const pid = ev.projectId;
    if (!acc[pid]) acc[pid] = [];
    acc[pid].push(ev);
    return acc;
  }, {});

  // ── Modal helpers ─────────────────────────────────────────────────────
  const openModal = (project) => {
    setModal({
      open: true,
      project,
      selectedEvaluatorId: "",
      assigning: false,
      error: null,
    });
    setSuccess(null);
  };

  const closeModal = () => {
    setModal({
      open: false,
      project: null,
      selectedEvaluatorId: "",
      assigning: false,
      error: null,
    });
  };

  // ── Assign evaluator ──────────────────────────────────────────────────
  const handleAssign = async () => {
    if (!modal.selectedEvaluatorId) {
      setModal((prev) => ({
        ...prev,
        error: "Please select an evaluator before confirming.",
      }));
      return;
    }
    setModal((prev) => ({ ...prev, assigning: true, error: null }));
    try {
      await assignEvaluator(modal.project.id, {
        evaluator_id: parseInt(modal.selectedEvaluatorId, 10),
      });
      const evalName = evaluators.find(
        (e) => e.id.toString() === modal.selectedEvaluatorId,
      )?.fullName;
      setSuccess(
        `Evaluator "${evalName}" assigned to "${modal.project.title}" successfully.`,
      );
      closeModal();
      await loadData();
    } catch (err) {
      setModal((prev) => ({
        ...prev,
        assigning: false,
        error:
          err.response?.data?.message || "Assignment failed. Please try again.",
      }));
    }
  };

  // ── Search filter ─────────────────────────────────────────────────────
  const filteredProjects = projects.filter((p) => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return (
      p.title?.toLowerCase().includes(q) ||
      p.creator?.fullName?.toLowerCase().includes(q) ||
      p.category?.toLowerCase().includes(q) ||
      p.status?.toLowerCase().includes(q)
    );
  });

  // ── Summary stats ─────────────────────────────────────────────────────
  const totalProjects = projects.length;
  const assignedCount = projects.filter(
    (p) => (evaluationsByProject[p.id]?.length ?? 0) > 0,
  ).length;

  // ── DataTable columns ─────────────────────────────────────────────────
  const columns = [
    {
      key: "title",
      label: "Project",
      render: (value, row) => (
        <div className="min-w-0">
          <p className="font-semibold text-slate-800 text-sm truncate max-w-xs">
            {value}
          </p>
          {row.category && (
            <p className="text-xs text-slate-400 mt-0.5">{row.category}</p>
          )}
        </div>
      ),
    },
    {
      key: "creator",
      label: "Student",
      render: (value) =>
        value ? (
          <p className="text-sm text-slate-700 font-medium truncate max-w-[140px]">
            {value.fullName}
          </p>
        ) : (
          <span className="text-slate-400 text-xs">—</span>
        ),
    },
    {
      key: "status",
      label: "Status",
      render: (value) => <StatusBadge status={value} />,
    },
    {
      key: "id",
      label: "Assigned Evaluators",
      render: (value) => {
        const evs = evaluationsByProject[value] || [];
        if (evs.length === 0) {
          return (
            <span className="inline-flex items-center gap-1.5 text-xs text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-full font-medium">
              Not Assigned
            </span>
          );
        }
        return (
          <div className="space-y-1">
            {evs.map((ev) => (
              <div key={ev.id} className="flex items-center gap-2">
                <div className="w-5 h-5 bg-violet-100 rounded-full flex items-center justify-center flex-shrink-0">
                  <span className="text-violet-700 font-bold text-xs">
                    {ev.evaluator?.fullName?.charAt(0)?.toUpperCase()}
                  </span>
                </div>
                <div>
                  <span className="text-xs font-medium text-slate-700">
                    {ev.evaluator?.fullName}
                  </span>
                  <StatusBadge status={ev.status} className="ml-2" />
                </div>
              </div>
            ))}
          </div>
        );
      },
    },
    {
      key: "id",
      label: "Action",
      render: (_, row) => (
        <Button size="sm" variant="outline" onClick={() => openModal(row)}>
          <ClipboardList size={13} aria-hidden="true" />
          Assign
        </Button>
      ),
    },
  ];

  return (
    <RoleBasedLayout>
      <div className="max-w-7xl mx-auto space-y-6">
        {/* ── Header ──────────────────────────────────────────────────── */}
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">
              Evaluator Assignment
            </h1>
            <p className="text-slate-500 mt-1 text-sm">
              Assign active evaluators to student projects for rubric-based
              evaluation. The system uses the active rubric automatically.
            </p>
          </div>

          {/* Summary counters */}
          {!loading && totalProjects > 0 && (
            <div className="flex items-center gap-3 flex-wrap">
              <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-lg px-3 py-2 shadow-sm">
                <div className="w-2 h-2 bg-emerald-500 rounded-full" />
                <span className="text-xs font-semibold text-slate-600">
                  {assignedCount} with evaluator
                </span>
              </div>
              {totalProjects - assignedCount > 0 && (
                <div className="flex items-center gap-2 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                  <div className="w-2 h-2 bg-amber-500 rounded-full animate-pulse" />
                  <span className="text-xs font-semibold text-amber-700">
                    {totalProjects - assignedCount} not assigned
                  </span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* ── Alerts ──────────────────────────────────────────────────── */}
        {error && (
          <Alert
            variant="error"
            message={error}
            onDismiss={() => setError(null)}
          />
        )}
        {success && (
          <Alert
            variant="success"
            message={success}
            onDismiss={() => setSuccess(null)}
          />
        )}

        {/* ── Search ──────────────────────────────────────────────────── */}
        <div className="relative max-w-sm">
          <Search
            size={15}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="text"
            placeholder="Search by project, student, or category…"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent placeholder-slate-400"
            aria-label="Search projects"
          />
        </div>

        {/* ── Projects Table ───────────────────────────────────────────── */}
        <div>
          <div className="flex items-center gap-2 mb-3">
            <Users size={15} className="text-slate-500" aria-hidden="true" />
            <h2 className="font-semibold text-slate-700 text-sm">
              All Projects
            </h2>
            {!loading && (
              <span className="text-xs text-slate-400 ml-1">
                ({filteredProjects.length}
                {searchQuery && ` of ${totalProjects}`})
              </span>
            )}
          </div>
          <DataTable
            columns={columns}
            data={filteredProjects}
            loading={loading}
            emptyMessage={
              searchQuery
                ? `No projects match "${searchQuery}".`
                : "No projects found. Projects will appear here once students register them."
            }
          />
        </div>

        {/* ── Available Evaluators Panel ───────────────────────────────── */}
        {!loading && evaluators.length > 0 && (
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
            <div className="flex items-center gap-2 mb-4">
              <ClipboardList
                size={15}
                className="text-violet-600"
                aria-hidden="true"
              />
              <h2 className="font-semibold text-slate-800 text-sm">
                Available Evaluators
              </h2>
              <span className="ml-1 text-xs text-slate-400">
                ({evaluators.length} active)
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
              {evaluators.map((e) => (
                <div
                  key={e.id}
                  className="flex items-center gap-3 bg-slate-50 rounded-lg p-3 border border-slate-100"
                >
                  <div className="w-9 h-9 bg-violet-100 rounded-full flex items-center justify-center flex-shrink-0">
                    <span className="text-violet-700 font-bold text-sm">
                      {e.fullName?.charAt(0)?.toUpperCase()}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-slate-800 truncate">
                      {e.fullName}
                    </p>
                    <p className="text-xs text-slate-500 truncate">
                      {e.department || e.email}
                    </p>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {e._count?.evaluations ?? 0} evaluation
                      {(e._count?.evaluations ?? 0) !== 1 ? "s" : ""}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── No evaluators warning ────────────────────────────────────── */}
        {!loading && evaluators.length === 0 && (
          <div className="flex items-start gap-3 bg-amber-50 border border-amber-200 rounded-xl p-5">
            <Info
              size={18}
              className="text-amber-500 flex-shrink-0 mt-px"
              aria-hidden="true"
            />
            <div>
              <p className="font-semibold text-amber-800 text-sm">
                No Active Evaluators Found
              </p>
              <p className="text-amber-700 text-xs mt-0.5 leading-relaxed">
                There are no active evaluator accounts in the system yet.
                Evaluator accounts must be created before assignments can be
                made.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* ── Assignment Modal ─────────────────────────────────────────── */}
      {modal.open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="eval-modal-title"
        >
          <div
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={closeModal}
            aria-hidden="true"
          />
          <div className="relative bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 z-10">
            {/* Header */}
            <div className="mb-5">
              <h2
                id="eval-modal-title"
                className="text-base font-bold text-slate-800 mb-1"
              >
                Assign Evaluator
              </h2>
              <p className="text-xs text-slate-500">
                Project:{" "}
                <span className="font-semibold text-slate-700">
                  {modal.project?.title}
                </span>
              </p>
              {modal.project?.creator && (
                <p className="text-xs text-slate-400 mt-0.5">
                  Student: {modal.project.creator.fullName}
                </p>
              )}
              <p className="text-xs text-indigo-600 mt-1.5 bg-indigo-50 border border-indigo-100 rounded px-2.5 py-1.5">
                The active rubric will be used automatically for this
                evaluation.
              </p>
            </div>

            {/* Modal error */}
            {modal.error && (
              <Alert
                variant="error"
                message={modal.error}
                onDismiss={() => setModal((prev) => ({ ...prev, error: null }))}
                className="mb-4"
              />
            )}

            {/* Evaluator select */}
            <div className="mb-6">
              <label
                htmlFor="evaluator-select"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                Select Evaluator{" "}
                <span className="text-rose-500" aria-hidden="true">
                  *
                </span>
              </label>
              <div className="relative">
                <select
                  id="evaluator-select"
                  value={modal.selectedEvaluatorId}
                  onChange={(e) =>
                    setModal((prev) => ({
                      ...prev,
                      selectedEvaluatorId: e.target.value,
                      error: null,
                    }))
                  }
                  disabled={modal.assigning || evaluators.length === 0}
                  className="w-full border border-slate-300 rounded-lg pl-3.5 pr-10 py-2.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent appearance-none bg-white disabled:opacity-60"
                >
                  <option value="">— Choose an evaluator —</option>
                  {evaluators.map((e) => (
                    <option key={e.id} value={e.id.toString()}>
                      {e.fullName}
                      {e.department ? ` · ${e.department}` : ""}
                      {" · "}
                      {e._count?.evaluations ?? 0} evaluation
                      {(e._count?.evaluations ?? 0) !== 1 ? "s" : ""}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  size={15}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                  aria-hidden="true"
                />
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-3 justify-end">
              <Button
                variant="outline"
                onClick={closeModal}
                disabled={modal.assigning}
              >
                Cancel
              </Button>
              <Button
                onClick={handleAssign}
                loading={modal.assigning}
                disabled={
                  !modal.selectedEvaluatorId ||
                  modal.assigning ||
                  evaluators.length === 0
                }
              >
                <ClipboardList size={14} aria-hidden="true" />
                Assign Evaluator
              </Button>
            </div>
          </div>
        </div>
      )}
    </RoleBasedLayout>
  );
};

export default EvaluatorAssignmentPage;
