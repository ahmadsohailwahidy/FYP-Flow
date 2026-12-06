import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Calendar, Plus, FileText } from "lucide-react";
import RoleBasedLayout from "../../components/common/RoleBasedLayout";
import DataTable from "../../components/common/DataTable";
import StatusBadge from "../../components/common/StatusBadge";
import ConfirmModal from "../../components/common/ConfirmModal";
import Button from "../../components/ui/Button";
import Alert from "../../components/ui/Alert";
import {
  getPresentations,
  publishPresentation,
  cancelPresentation,
} from "../../services/presentation.service";

const formatDate = (dateStr) => {
  if (!dateStr) return "—";
  return new Date(dateStr).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
};

/**
 * PresentationSchedulePage — /admin/presentations
 * Phase 8 — Admin views, publishes, and cancels presentation schedules.
 */
const PresentationSchedulePage = () => {
  const navigate = useNavigate();

  const [schedules, setSchedules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  // Confirm modal state — tracks which action is pending
  const [confirmAction, setConfirmAction] = useState(null);
  // confirmAction shape: { type: 'publish' | 'cancel', id, projectTitle }
  const [actionLoading, setActionLoading] = useState(false);

  // ── Load schedules ────────────────────────────────────────────────────
  const loadSchedules = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getPresentations();
      setSchedules(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to load presentation schedules.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSchedules();
  }, [loadSchedules]);

  // ── Publish handler ───────────────────────────────────────────────────
  const handlePublish = async () => {
    if (!confirmAction) return;
    setActionLoading(true);
    try {
      await publishPresentation(confirmAction.id);
      setSuccess(
        `Schedule for "${confirmAction.projectTitle}" published successfully. It is now visible to all users.`,
      );
      setConfirmAction(null);
      await loadSchedules();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to publish schedule.");
      setConfirmAction(null);
    } finally {
      setActionLoading(false);
    }
  };

  // ── Cancel handler ────────────────────────────────────────────────────
  const handleCancel = async () => {
    if (!confirmAction) return;
    setActionLoading(true);
    try {
      await cancelPresentation(confirmAction.id);
      setSuccess(
        `Schedule for "${confirmAction.projectTitle}" cancelled. The record has been retained.`,
      );
      setConfirmAction(null);
      await loadSchedules();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to cancel schedule.");
      setConfirmAction(null);
    } finally {
      setActionLoading(false);
    }
  };

  // ── Statistics ────────────────────────────────────────────────────────
  const draftCount = schedules.filter((s) => s.status === "draft").length;
  const publishedCount = schedules.filter(
    (s) => s.status === "published",
  ).length;
  const cancelledCount = schedules.filter(
    (s) => s.status === "cancelled",
  ).length;

  // ── DataTable columns — render(cellValue, row) ────────────────────────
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
          {value?.creator?.fullName && (
            <p className="text-xs text-slate-500 mt-0.5">
              by {value.creator.fullName}
            </p>
          )}
        </div>
      ),
    },
    {
      key: "scheduledDate",
      label: "Date",
      render: (value) => (
        <span className="text-sm font-medium text-slate-700">
          {formatDate(value)}
        </span>
      ),
    },
    {
      key: "timeSlot",
      label: "Time Slot",
      render: (value) => (
        <span className="text-sm text-slate-600">{value || "—"}</span>
      ),
    },
    {
      key: "venue",
      label: "Venue",
      render: (value) => (
        <span className="text-sm text-slate-600 truncate max-w-[120px]">
          {value || "—"}
        </span>
      ),
    },
    {
      key: "panelInfo",
      label: "Panel Info",
      render: (value) =>
        value ? (
          <span
            className="text-xs text-slate-500 line-clamp-2 max-w-[140px]"
            title={value}
          >
            {value}
          </span>
        ) : (
          <span className="text-xs text-slate-300 italic">Not specified</span>
        ),
    },
    {
      key: "status",
      label: "Status",
      render: (value) => <StatusBadge status={value} />,
    },
    {
      key: "id",
      label: "Actions",
      render: (value, row) => (
        <div className="flex items-center gap-2 flex-wrap">
          {/* Edit — only for draft */}
          {row.status === "draft" && (
            <button
              onClick={() => navigate(`/admin/presentations/${value}/edit`)}
              className="text-xs text-indigo-600 hover:text-indigo-800 font-medium transition-colors"
            >
              Edit
            </button>
          )}

          {/* Publish — only for draft */}
          {row.status === "draft" && (
            <button
              onClick={() =>
                setConfirmAction({
                  type: "publish",
                  id: value,
                  projectTitle: row.project?.title || "this project",
                })
              }
              className="text-xs text-emerald-600 hover:text-emerald-800 font-medium transition-colors"
            >
              Publish
            </button>
          )}

          {/* Cancel — for draft and published only */}
          {(row.status === "draft" || row.status === "published") && (
            <button
              onClick={() =>
                setConfirmAction({
                  type: "cancel",
                  id: value,
                  projectTitle: row.project?.title || "this project",
                })
              }
              className="text-xs text-rose-600 hover:text-rose-800 font-medium transition-colors"
            >
              Cancel
            </button>
          )}

          {/* No actions for cancelled */}
          {row.status === "cancelled" && (
            <span className="text-xs text-slate-400 italic">—</span>
          )}
        </div>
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
              Presentation Schedules
            </h1>
            <p className="text-slate-500 mt-1 text-sm">
              Create and manage final defense presentation schedules for student
              projects.
            </p>
          </div>
          <Button onClick={() => navigate("/admin/presentations/new")}>
            <Plus size={15} aria-hidden="true" />
            New Schedule
          </Button>
        </div>

        {/* ── Status summary chips ─────────────────────────────────────── */}
        {!loading && schedules.length > 0 && (
          <div className="flex gap-3 flex-wrap">
            <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-lg px-3 py-2 shadow-sm">
              <div className="w-2 h-2 bg-slate-400 rounded-full" />
              <span className="text-xs font-semibold text-slate-600">
                {draftCount} Draft
              </span>
            </div>
            <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-lg px-3 py-2 shadow-sm">
              <div className="w-2 h-2 bg-emerald-500 rounded-full" />
              <span className="text-xs font-semibold text-slate-600">
                {publishedCount} Published
              </span>
            </div>
            {cancelledCount > 0 && (
              <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-lg px-3 py-2 shadow-sm">
                <div className="w-2 h-2 bg-rose-400 rounded-full" />
                <span className="text-xs font-semibold text-slate-600">
                  {cancelledCount} Cancelled
                </span>
              </div>
            )}
          </div>
        )}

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

        {/* ── Schedules table ──────────────────────────────────────────── */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center gap-2">
            <Calendar size={16} className="text-slate-500" aria-hidden="true" />
            <h2 className="font-semibold text-slate-800 text-sm">
              All Schedules
            </h2>
            {!loading && (
              <span className="ml-auto text-xs text-slate-400">
                {schedules.length} schedule
                {schedules.length !== 1 ? "s" : ""}
              </span>
            )}
          </div>
          <DataTable
            columns={columns}
            data={schedules}
            loading={loading}
            emptyMessage="No presentation schedules yet. Click 'New Schedule' to create the first one."
          />
        </div>

        {/* ── Info panel ──────────────────────────────────────────────── */}
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-5">
          <div className="flex items-start gap-3">
            <div className="w-7 h-7 bg-blue-100 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5">
              <FileText
                size={14}
                className="text-blue-600"
                aria-hidden="true"
              />
            </div>
            <div>
              <h3 className="font-semibold text-blue-800 text-sm mb-1">
                How Scheduling Works
              </h3>
              <p className="text-blue-600 text-xs leading-relaxed">
                Schedules are saved as <strong>Draft</strong> first. Publish a
                draft to make it visible to students, supervisors, and
                evaluators. Use <strong>Cancel</strong> to mark a schedule as
                cancelled — the record is always retained for reference. Each
                project can have only one schedule.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* ── Confirm Modal — Publish ──────────────────────────────────── */}
      <ConfirmModal
        isOpen={confirmAction?.type === "publish"}
        title="Publish Schedule"
        message={`Publishing the schedule for "${confirmAction?.projectTitle}" will make it immediately visible to the student, supervisor, and evaluators. Are you sure it is ready to publish?`}
        confirmLabel="Publish Now"
        cancelLabel="Not Yet"
        confirmVariant="primary"
        onConfirm={handlePublish}
        onCancel={() => setConfirmAction(null)}
        loading={actionLoading}
      />

      {/* ── Confirm Modal — Cancel ───────────────────────────────────── */}
      <ConfirmModal
        isOpen={confirmAction?.type === "cancel"}
        title="Cancel Schedule"
        message={`This will mark the schedule for "${confirmAction?.projectTitle}" as cancelled. The record will be retained but the schedule will no longer be shown as active. This cannot be undone.`}
        confirmLabel="Yes, Cancel It"
        cancelLabel="Keep Schedule"
        confirmVariant="danger"
        onConfirm={handleCancel}
        onCancel={() => setConfirmAction(null)}
        loading={actionLoading}
      />
    </RoleBasedLayout>
  );
};

export default PresentationSchedulePage;
