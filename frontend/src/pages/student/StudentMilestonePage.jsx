import { useState, useEffect, useCallback } from "react";
import { useParams, Link } from "react-router-dom";
import {
  CheckSquare,
  Clock,
  FileText,
  ChevronDown,
  ChevronUp,
  MessageSquare,
  Upload,
  ArrowLeft,
} from "lucide-react";
import RoleBasedLayout from "../../components/common/RoleBasedLayout";
import StatusBadge from "../../components/common/StatusBadge";
import FileUpload from "../../components/forms/FileUpload";
import Button from "../../components/ui/Button";
import Alert from "../../components/ui/Alert";
import {
  getProjectMilestones,
  submitMilestone,
} from "../../services/milestone.service";

const SERVER_BASE = (
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api"
).replace("/api", "");

const formatDate = (dateStr) => {
  if (!dateStr) return "—";

  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
};

const getEndOfDay = (dateStr) => {
  const date = new Date(dateStr);
  date.setHours(23, 59, 59, 999);
  return date;
};

const isOverdue = (dueDateStr) =>
  dueDateStr && new Date() > getEndOfDay(dueDateStr);

const canSubmit = (effectiveStatus) =>
  ["not_submitted", "late", "needs_improvement"].includes(effectiveStatus);

const getEffectiveStatus = (template, submission, backendStatus) => {
  if (backendStatus) return backendStatus;
  if (submission?.status) return submission.status;

  if (template?.dueDate && new Date() > getEndOfDay(template.dueDate)) {
    return "late";
  }

  return "not_submitted";
};

const StudentMilestonePage = () => {
  const { id: projectId } = useParams();

  if (!projectId || projectId === "undefined") {
  return (
    <RoleBasedLayout>
      <div className="max-w-5xl mx-auto">
        <Alert variant="error">
          Project ID is missing. Please open milestones from My Project page.
        </Alert>
        <Link
          to="/student/project"
          className="inline-flex items-center justify-center mt-4 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors"
        >
          Go to My Project
        </Link>
      </div>
    </RoleBasedLayout>
  );
}

  const [milestones, setMilestones] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState(null);
  const [pageSuccess, setPageSuccess] = useState(null);

  const [activeFormId, setActiveFormId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);

  const [formState, setFormState] = useState({});
  const [expandedFeedback, setExpandedFeedback] = useState({});

  const loadMilestones = useCallback(async () => {
    try {
      setLoading(true);
      setPageError(null);

      const data = await getProjectMilestones(projectId);

      setMilestones(Array.isArray(data) ? data : []);
    } catch (err) {
      setPageError(err.response?.data?.message || "Failed to load milestones.");
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    loadMilestones();
  }, [loadMilestones]);

  const setFile = (templateId, file) =>
    setFormState((prev) => ({
      ...prev,
      [templateId]: { ...prev[templateId], file },
    }));

  const clearFile = (templateId) =>
    setFormState((prev) => ({
      ...prev,
      [templateId]: { ...prev[templateId], file: null },
    }));

  const setNotes = (templateId, notes) =>
    setFormState((prev) => ({
      ...prev,
      [templateId]: { ...prev[templateId], notes },
    }));

  const handleSubmit = async (templateId) => {
    if (submitting) return;

    const state = formState[templateId] || {};

    if (!state.file && !state.notes?.trim()) {
      setSubmitError("Please upload a file or add notes before submitting.");
      return;
    }

    setSubmitting(true);
    setSubmitError(null);
    setPageSuccess(null);

    try {
      const fd = new FormData();

      if (state.file) {
        fd.append("file", state.file);
      }

      if (state.notes?.trim()) {
        fd.append("notes", state.notes.trim());
      }

      await submitMilestone(projectId, templateId, fd);

      setPageSuccess("Milestone submitted successfully!");
      setActiveFormId(null);
      setFormState((prev) => ({ ...prev, [templateId]: {} }));

      await loadMilestones();
    } catch (err) {
      setSubmitError(
        err.response?.data?.message || "Submission failed. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const cancelForm = (templateId) => {
    setActiveFormId(null);
    setSubmitError(null);
    setFormState((prev) => ({ ...prev, [templateId]: {} }));
  };

  if (loading) {
    return (
      <RoleBasedLayout>
        <div className="flex items-center justify-center py-24">
          <div className="w-10 h-10 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin" />
        </div>
      </RoleBasedLayout>
    );
  }

  return (
    <RoleBasedLayout>
      <div className="max-w-3xl mx-auto space-y-6">
        <div>
          <Link
            to="/student/dashboard"
            className="inline-flex items-center gap-1.5 text-xs text-indigo-600 hover:text-indigo-800 mb-3 transition-colors"
          >
            <ArrowLeft size={12} aria-hidden="true" />
            Back to Dashboard
          </Link>

          <h1 className="text-2xl font-bold text-slate-800">
            Project Milestones
          </h1>

          <p className="text-slate-500 mt-1 text-sm">
            Submit your deliverables and track feedback from your supervisor.
          </p>
        </div>

        {pageError && (
          <Alert
            variant="error"
            message={pageError}
            onDismiss={() => setPageError(null)}
          />
        )}

        {pageSuccess && (
          <Alert
            variant="success"
            message={pageSuccess}
            onDismiss={() => setPageSuccess(null)}
          />
        )}

        {submitError && (
          <Alert
            variant="error"
            message={submitError}
            onDismiss={() => setSubmitError(null)}
          />
        )}

        {milestones.length === 0 && (
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-12 text-center">
            <CheckSquare
              size={40}
              className="text-slate-300 mx-auto mb-4"
              aria-hidden="true"
            />
            <h3 className="font-semibold text-slate-600 mb-2">
              No Milestones Configured
            </h3>
            <p className="text-sm text-slate-400">
              Your administrator has not set up milestone templates yet. Check
              back soon.
            </p>
          </div>
        )}

        {milestones.map((item, idx) => {
          const { template, submission } = item;

          const effectiveStatus = getEffectiveStatus(
            template,
            submission,
            item.effectiveStatus,
          );

          const isFormOpen = activeFormId === template.id;
          const formData = formState[template.id] || {};
          const hasFeedback = (submission?.feedback?.length ?? 0) > 0;
          const isFeedbackOpen = expandedFeedback[template.id];

          return (
            <div
              key={template.id}
              className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden"
            >
              <div className="px-6 py-4 flex items-start gap-4">
                <div className="w-9 h-9 bg-indigo-100 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5">
                  <span className="text-indigo-700 font-bold text-sm">
                    {idx + 1}
                  </span>
                </div>

                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-slate-800 text-sm">
                    {template.name}
                  </h3>

                  {template.description && (
                    <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                      {template.description}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-4 mt-2">
                    <span
                      className={`flex items-center gap-1 text-xs ${
                        isOverdue(template.dueDate) &&
                        effectiveStatus === "late"
                          ? "text-rose-600 font-medium"
                          : "text-slate-500"
                      }`}
                    >
                      <Clock size={11} aria-hidden="true" />
                      Due {formatDate(template.dueDate)}
                    </span>

                    {template.openDate && (
                      <span className="text-xs text-slate-400">
                        Opens {formatDate(template.openDate)}
                      </span>
                    )}
                  </div>
                </div>

                <StatusBadge status={effectiveStatus} />
              </div>

              {submission && (
                <div className="px-6 pb-4 border-t border-slate-100 pt-4">
                  <div className="bg-slate-50 rounded-lg p-4 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-slate-600">
                        Last submitted
                      </span>
                      <span className="text-xs text-slate-400">
                        {formatDate(submission.submittedAt)}
                      </span>
                    </div>

                    {submission.notes && (
                      <div>
                        <span className="text-xs font-medium text-slate-600">
                          Notes:
                        </span>
                        <p className="text-xs text-slate-700 mt-0.5 leading-relaxed">
                          {submission.notes}
                        </p>
                      </div>
                    )}

                    {submission.fileUrl && (
                      <div className="flex items-center gap-2">
                        <FileText
                          size={13}
                          className="text-indigo-500 flex-shrink-0"
                          aria-hidden="true"
                        />
                        <a
                          href={`${SERVER_BASE}${submission.fileUrl}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs text-indigo-600 hover:underline font-medium"
                        >
                          View Uploaded File
                        </a>
                      </div>
                    )}
                  </div>

                  {hasFeedback && (
                    <div className="mt-3">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedFeedback((prev) => ({
                            ...prev,
                            [template.id]: !isFeedbackOpen,
                          }))
                        }
                        className="flex items-center gap-2 text-xs font-medium text-slate-600 hover:text-indigo-600 transition-colors"
                      >
                        <MessageSquare size={13} aria-hidden="true" />
                        Supervisor Feedback ({submission.feedback.length})
                        {isFeedbackOpen ? (
                          <ChevronUp size={13} aria-hidden="true" />
                        ) : (
                          <ChevronDown size={13} aria-hidden="true" />
                        )}
                      </button>

                      {isFeedbackOpen && (
                        <div className="mt-3 space-y-3">
                          {submission.feedback.map((fb) => (
                            <div
                              key={fb.id}
                              className="bg-amber-50 border border-amber-100 rounded-lg p-4"
                            >
                              <div className="flex items-center justify-between mb-2">
                                <span className="text-xs font-semibold text-amber-800">
                                  {fb.supervisor?.fullName || "Supervisor"}
                                </span>

                                <div className="flex items-center gap-2">
                                  <StatusBadge status={fb.statusGiven} />
                                  <span className="text-xs text-amber-500">
                                    {formatDate(fb.createdAt)}
                                  </span>
                                </div>
                              </div>

                              <p className="text-xs text-amber-900 leading-relaxed">
                                {fb.comments}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {canSubmit(effectiveStatus) && (
                <div className="px-6 pb-5 border-t border-slate-100">
                  {!isFormOpen ? (
                    <button
                      type="button"
                      onClick={() => {
                        setActiveFormId(template.id);
                        setSubmitError(null);
                      }}
                      className="mt-4 inline-flex items-center gap-2 text-sm text-indigo-600 font-medium hover:text-indigo-800 transition-colors"
                    >
                      <Upload size={14} aria-hidden="true" />
                      {effectiveStatus === "needs_improvement"
                        ? "Resubmit Milestone"
                        : "Submit Milestone"}
                    </button>
                  ) : (
                    <div className="mt-4 space-y-4">
                      <FileUpload
                        onFileSelect={(file) => setFile(template.id, file)}
                        onFileClear={() => clearFile(template.id)}
                        label="Upload your deliverable (PDF or ZIP)"
                      />

                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1.5">
                          Notes{" "}
                          <span className="font-normal text-slate-400">
                            (required if no file uploaded)
                          </span>
                        </label>

                        <textarea
                          value={formData.notes || ""}
                          onChange={(e) =>
                            setNotes(template.id, e.target.value)
                          }
                          rows={3}
                          placeholder="Describe what you have completed..."
                          className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-none"
                          disabled={submitting}
                        />
                      </div>

                      <div className="flex gap-3">
                        <Button
                          size="sm"
                          onClick={() => handleSubmit(template.id)}
                          loading={submitting}
                          disabled={submitting}
                        >
                          {effectiveStatus === "needs_improvement"
                            ? "Resubmit"
                            : "Submit"}
                        </Button>

                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => cancelForm(template.id)}
                          disabled={submitting}
                        >
                          Cancel
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </RoleBasedLayout>
  );
};

export default StudentMilestonePage;
