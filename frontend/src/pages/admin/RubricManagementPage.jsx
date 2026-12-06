import { useState, useEffect, useCallback } from "react";
import {
  ClipboardList,
  Plus,
  CheckSquare,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import RoleBasedLayout from "../../components/common/RoleBasedLayout";
import DataTable from "../../components/common/DataTable";
import StatusBadge from "../../components/common/StatusBadge";
import ConfirmModal from "../../components/common/ConfirmModal";
import RubricForm from "../../components/forms/RubricForm";
import RubricCriterionForm from "../../components/forms/RubricCriterionForm";
import Button from "../../components/ui/Button";
import Alert from "../../components/ui/Alert";
import {
  getRubrics,
  createRubric,
  getRubricById,
  addRubricCriterion,
  activateRubric,
} from "../../services/rubric.service";

/**
 * RubricManagementPage — /admin/rubrics
 * Phase 7 — Admin creates rubrics, adds criteria, and activates a rubric.
 */
const RubricManagementPage = () => {
  const [rubrics, setRubrics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  // Create rubric form toggle
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [createLoading, setCreateLoading] = useState(false);

  // Selected rubric for criteria view
  const [selectedRubric, setSelectedRubric] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  // Add criterion form toggle
  const [showCriterionForm, setShowCriterionForm] = useState(false);
  const [criterionLoading, setCriterionLoading] = useState(false);

  // Activate confirm modal
  const [activateTarget, setActivateTarget] = useState(null);
  const [activateLoading, setActivateLoading] = useState(false);

  // ── Load all rubrics ─────────────────────────────────────────────────
  const loadRubrics = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getRubrics();
      setRubrics(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load rubrics.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRubrics();
  }, [loadRubrics]);

  // ── Load rubric detail (with criteria) ───────────────────────────────
  const loadRubricDetail = async (rubricId) => {
    setLoadingDetail(true);
    try {
      const data = await getRubricById(rubricId);
      setSelectedRubric(data);
      setShowCriterionForm(false);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load rubric details.");
    } finally {
      setLoadingDetail(false);
    }
  };

  // ── Create rubric ────────────────────────────────────────────────────
  const handleCreateRubric = async (formData) => {
    setCreateLoading(true);
    try {
      await createRubric(formData);
      setSuccess(`Rubric "${formData.name}" created successfully.`);
      setShowCreateForm(false);
      await loadRubrics();
    } finally {
      setCreateLoading(false);
    }
  };

  // ── Add criterion ────────────────────────────────────────────────────
  const handleAddCriterion = async (formData) => {
    if (!selectedRubric) return;
    setCriterionLoading(true);
    try {
      await addRubricCriterion(selectedRubric.id, formData);
      setSuccess(`Criterion "${formData.criterion_name}" added successfully.`);
      setShowCriterionForm(false);
      // Refresh the selected rubric detail to show new criterion
      await loadRubricDetail(selectedRubric.id);
    } finally {
      setCriterionLoading(false);
    }
  };

  // ── Activate rubric ──────────────────────────────────────────────────
  const handleActivate = async () => {
    if (!activateTarget) return;
    setActivateLoading(true);
    try {
      await activateRubric(activateTarget.id);
      setSuccess(`"${activateTarget.name}" is now the active rubric.`);
      setActivateTarget(null);
      // Refresh list to show updated isActive state
      await loadRubrics();
      // Refresh detail panel if the activated rubric is currently selected
      if (selectedRubric?.id === activateTarget.id) {
        await loadRubricDetail(activateTarget.id);
      } else if (selectedRubric) {
        await loadRubricDetail(selectedRubric.id);
      }
    } catch (err) {
      setError(err.response?.data?.message || "Failed to activate rubric.");
      setActivateTarget(null);
    } finally {
      setActivateLoading(false);
    }
  };

  // ── DataTable column definitions (render signature: cellValue, row) ──
  const columns = [
    {
      key: "name",
      label: "Rubric Name",
      render: (value, row) => (
        <div className="min-w-0">
          <p className="font-semibold text-slate-800 text-sm">{value}</p>
          {row.description && (
            <p className="text-xs text-slate-400 mt-0.5 line-clamp-1">
              {row.description}
            </p>
          )}
        </div>
      ),
    },
    {
      key: "isActive",
      label: "Status",
      render: (value) =>
        value ? (
          <StatusBadge status="active" />
        ) : (
          <StatusBadge status="inactive" />
        ),
    },
    {
      key: "_count",
      label: "Criteria",
      render: (value) => (
        <span className="text-sm text-slate-600">
          {value?.criteria ?? 0} criteria
        </span>
      ),
    },
    {
      key: "createdAt",
      label: "Created",
      render: (value) => (
        <span className="text-xs text-slate-400">
          {new Date(value).toLocaleDateString("en-US", {
            year: "numeric",
            month: "short",
            day: "numeric",
          })}
        </span>
      ),
    },
    {
      key: "id",
      label: "Actions",
      render: (_, row) => (
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => loadRubricDetail(row.id)}
            className="text-xs text-indigo-600 hover:text-indigo-800 font-medium transition-colors"
          >
            {selectedRubric?.id === row.id ? "Hide" : "View Criteria"}
          </button>
          {!row.isActive && (
            <button
              onClick={() => setActivateTarget(row)}
              className="text-xs text-emerald-600 hover:text-emerald-800 font-medium transition-colors"
            >
              Activate
            </button>
          )}
          {row.isActive && (
            <span className="text-xs text-emerald-500 font-medium">
              ✓ Active
            </span>
          )}
        </div>
      ),
    },
  ];

  const criteriaColumns = [
    {
      key: "orderIndex",
      label: "#",
      render: (value) => (
        <span className="font-bold text-slate-400 text-xs">{value}</span>
      ),
    },
    {
      key: "criterionName",
      label: "Criterion Name",
      render: (value, row) => (
        <div>
          <p className="font-medium text-slate-800 text-sm">{value}</p>
          {row.description && (
            <p className="text-xs text-slate-400 mt-0.5">{row.description}</p>
          )}
        </div>
      ),
    },
    {
      key: "maxScore",
      label: "Max Score",
      render: (value) => (
        <span className="text-sm font-semibold text-slate-700">
          {parseFloat(value)}
        </span>
      ),
    },
    {
      key: "weight",
      label: "Weight",
      render: (value) => (
        <span className="text-sm text-slate-600">{parseFloat(value)}×</span>
      ),
    },
  ];

  return (
    <RoleBasedLayout>
      <div className="max-w-5xl mx-auto space-y-6">
        {/* ── Header ──────────────────────────────────────────────────── */}
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">
              Rubric Management
            </h1>
            <p className="text-slate-500 mt-1 text-sm">
              Create evaluation rubrics, add scoring criteria, and activate one
              rubric for use across all evaluations.
            </p>
          </div>
          <Button
            onClick={() => {
              setShowCreateForm(true);
              setSuccess(null);
              setError(null);
            }}
          >
            <Plus size={15} aria-hidden="true" />
            Create Rubric
          </Button>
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

        {/* ── Create Rubric Panel ──────────────────────────────────────── */}
        {showCreateForm && (
          <div className="bg-white rounded-xl border border-indigo-200 shadow-sm p-6">
            <div className="flex items-center gap-2 mb-5">
              <ClipboardList
                size={18}
                className="text-indigo-600"
                aria-hidden="true"
              />
              <h2 className="font-semibold text-slate-800">
                Create New Rubric
              </h2>
            </div>
            <RubricForm
              onSubmit={handleCreateRubric}
              onCancel={() => setShowCreateForm(false)}
              loading={createLoading}
            />
          </div>
        )}

        {/* ── Rubrics Table ───────────────────────────────────────────── */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center gap-2">
            <ClipboardList
              size={16}
              className="text-slate-500"
              aria-hidden="true"
            />
            <h2 className="font-semibold text-slate-800 text-sm">
              All Rubrics
            </h2>
            {!loading && (
              <span className="ml-auto text-xs text-slate-400">
                {rubrics.length} rubric{rubrics.length !== 1 ? "s" : ""}
              </span>
            )}
          </div>
          <DataTable
            columns={columns}
            data={rubrics}
            loading={loading}
            emptyMessage="No rubrics created yet. Click 'Create Rubric' to get started."
          />
        </div>

        {/* ── Selected Rubric Criteria Panel ──────────────────────────── */}
        {selectedRubric && (
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            {/* Panel header */}
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4 flex-wrap">
              <div className="flex items-center gap-2">
                <CheckSquare
                  size={16}
                  className="text-indigo-500"
                  aria-hidden="true"
                />
                <h2 className="font-semibold text-slate-800 text-sm">
                  Criteria for:{" "}
                  <span className="text-indigo-700">{selectedRubric.name}</span>
                </h2>
                {selectedRubric.isActive && (
                  <StatusBadge status="active" className="ml-1" />
                )}
              </div>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  onClick={() => {
                    setShowCriterionForm(true);
                    setSuccess(null);
                  }}
                >
                  <Plus size={13} aria-hidden="true" />
                  Add Criterion
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    setSelectedRubric(null);
                    setShowCriterionForm(false);
                  }}
                >
                  Close
                </Button>
              </div>
            </div>

            {/* Add criterion form */}
            {showCriterionForm && (
              <div className="px-6 py-5 border-b border-slate-200 bg-slate-50">
                <h3 className="text-sm font-semibold text-slate-700 mb-4">
                  Add New Criterion
                </h3>
                <RubricCriterionForm
                  onSubmit={handleAddCriterion}
                  onCancel={() => setShowCriterionForm(false)}
                  loading={criterionLoading}
                />
              </div>
            )}

            {/* Criteria table */}
            {loadingDetail ? (
              <div className="flex items-center justify-center py-10">
                <div className="w-7 h-7 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin" />
              </div>
            ) : (
              <DataTable
                columns={criteriaColumns}
                data={
                  Array.isArray(selectedRubric.criteria)
                    ? selectedRubric.criteria
                    : []
                }
                emptyMessage="No criteria added yet. Click 'Add Criterion' to add the first one."
              />
            )}

            {/* Summary footer */}
            {Array.isArray(selectedRubric.criteria) &&
              selectedRubric.criteria.length > 0 && (
                <div className="px-6 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
                  <span>
                    {selectedRubric.criteria.length} criterion/criteria total
                  </span>
                  <span>
                    Total max weighted score:{" "}
                    <span className="font-bold text-slate-700">
                      {selectedRubric.criteria
                        .reduce(
                          (sum, c) =>
                            sum + parseFloat(c.maxScore) * parseFloat(c.weight),
                          0,
                        )
                        .toFixed(2)}
                    </span>
                  </span>
                </div>
              )}
          </div>
        )}

        {/* ── Info panel ──────────────────────────────────────────────── */}
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-5">
          <div className="flex items-start gap-3">
            <div className="w-7 h-7 bg-blue-100 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5">
              <ClipboardList
                size={14}
                className="text-blue-600"
                aria-hidden="true"
              />
            </div>
            <div>
              <h3 className="font-semibold text-blue-800 text-sm mb-1">
                How Rubrics Work
              </h3>
              <p className="text-blue-600 text-xs leading-relaxed">
                Only one rubric can be active at a time. When you assign an
                evaluator to a project, the system automatically uses the active
                rubric. Activate a rubric before assigning evaluators. Each
                criterion has a maximum score and a weight used to calculate the
                total weighted score.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* ── Activate Confirm Modal ───────────────────────────────────── */}
      <ConfirmModal
        isOpen={!!activateTarget}
        title="Activate Rubric"
        message={`This will activate "${activateTarget?.name}" and deactivate all other rubrics. Any new evaluations assigned after this will use this rubric. Are you sure?`}
        confirmLabel="Activate"
        cancelLabel="Cancel"
        confirmVariant="primary"
        onConfirm={handleActivate}
        onCancel={() => setActivateTarget(null)}
        loading={activateLoading}
      />
    </RoleBasedLayout>
  );
};

export default RubricManagementPage;
