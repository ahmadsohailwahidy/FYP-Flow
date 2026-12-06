import { useState, useEffect, useCallback } from "react";
import {
  CheckSquare,
  Clock,
  FileText,
  ChevronDown,
  ChevronUp,
  FolderOpen,
} from "lucide-react";
import RoleBasedLayout from "../../components/common/RoleBasedLayout";
import StatusBadge from "../../components/common/StatusBadge";
import FeedbackBox from "../../components/forms/FeedbackBox";
import Alert from "../../components/ui/Alert";
import { getSupervisorMilestones } from "../../services/milestone.service";
import { postFeedback } from "../../services/feedback.service";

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

const SupervisorMilestonesPage = () => {
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  // Track which submission's feedback form is open
  const [openFeedbackId, setOpenFeedbackId] = useState(null);
  const [feedbackLoading, setFeedbackLoading] = useState(false);

  // Track which milestone detail is expanded
  const [expandedIds, setExpandedIds] = useState({});

  // Load supervised milestone submissions on mount
  const loadSubmissions = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const data = await getSupervisorMilestones();

      setSubmissions(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to load milestone submissions.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSubmissions();
  }, [loadSubmissions]);

  const handlePostFeedback = async (submissionId, feedbackData) => {
    setFeedbackLoading(true);
    setError(null);
    setSuccess(null);

    try {
      await postFeedback(submissionId, feedbackData);

      setSuccess(
        feedbackData.status_given === "accepted"
          ? "Milestone marked as accepted. The student has been notified."
          : "Feedback submitted successfully. The student has been notified.",
      );

      setOpenFeedbackId(null);

      await loadSubmissions();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to submit feedback.");
    } finally {
      setFeedbackLoading(false);
    }
  };

  const canGiveFeedback = (status) =>
    ["submitted", "late", "needs_improvement"].includes(status);

  const toggleExpanded = (submissionId) => {
    setExpandedIds((prev) => ({
      ...prev,
      [submissionId]: !prev[submissionId],
    }));
  };

  return (
    <RoleBasedLayout>
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-slate-800">
            Milestone Reviews
          </h1>
          <p className="text-slate-500 mt-1 text-sm">
            Review student milestone submissions and provide feedback.
          </p>
        </div>

        {/* Alerts */}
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

        {/* Loading */}
        {loading && (
          <div className="flex items-center justify-center py-20">
            <div className="w-10 h-10 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin" />
          </div>
        )}

        {/* Empty state */}
        {!loading && submissions.length === 0 && (
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-12 text-center">
            <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-5">
              <FolderOpen
                size={28}
                className="text-slate-400"
                aria-hidden="true"
              />
            </div>

            <h3 className="text-base font-semibold text-slate-700 mb-2">
              No Milestone Submissions
            </h3>

            <p className="text-sm text-slate-500 leading-relaxed max-w-sm mx-auto">
              No students have submitted milestones for your assigned projects
              yet.
            </p>
          </div>
        )}

        {/* Submission list */}
        {!loading &&
          submissions.map((submission, idx) => {
            const isExpanded = expandedIds[submission.id];
            const isFeedbackOpen = openFeedbackId === submission.id;

            return (
              <div
                key={submission.id}
                className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden"
              >
                {/* Submission summary row */}
                <div className="px-6 py-4 flex items-center gap-4">
                  <div className="w-8 h-8 bg-slate-100 rounded-lg flex items-center justify-center flex-shrink-0">
                    <span className="text-slate-600 font-bold text-xs">
                      {idx + 1}
                    </span>
                  </div>

                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-slate-800 text-sm truncate">
                      {submission.milestoneTemplate?.name || "Milestone"}
                    </p>

                    <p className="text-xs text-slate-500 mt-0.5 truncate">
                      Project: {submission.project?.title || "—"}
                    </p>

                    <p className="text-xs text-slate-500 mt-0.5 truncate">
                      Student: {submission.submitter?.fullName || "—"}
                    </p>

                    <div className="flex items-center gap-1 text-xs text-slate-400 mt-1">
                      <Clock size={10} aria-hidden="true" />
                      Due {formatDate(submission.milestoneTemplate?.dueDate)}
                    </div>
                  </div>

                  <StatusBadge status={submission.status} />

                  <button
                    type="button"
                    onClick={() => toggleExpanded(submission.id)}
                    className="p-1.5 text-slate-400 hover:text-slate-600 transition-colors rounded-lg hover:bg-slate-100"
                    aria-label={
                      isExpanded ? "Collapse details" : "Expand details"
                    }
                  >
                    {isExpanded ? (
                      <ChevronUp size={16} aria-hidden="true" />
                    ) : (
                      <ChevronDown size={16} aria-hidden="true" />
                    )}
                  </button>
                </div>

                {/* Expanded submission detail */}
                {isExpanded && (
                  <div className="border-t border-slate-100 px-6 py-5 space-y-4">
                    <div className="bg-slate-50 rounded-lg p-4 space-y-2.5">
                      {submission.notes && (
                        <div>
                          <p className="text-xs font-medium text-slate-600">
                            Student Notes:
                          </p>
                          <p className="text-xs text-slate-700 mt-0.5 leading-relaxed">
                            {submission.notes}
                          </p>
                        </div>
                      )}

                      {submission.fileUrl ? (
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
                            Download Submission File
                          </a>
                        </div>
                      ) : (
                        <p className="text-xs text-slate-400 italic">
                          No file attached — notes only submission.
                        </p>
                      )}

                      <p className="text-xs text-slate-400">
                        Submitted: {formatDate(submission.submittedAt)}
                      </p>
                    </div>

                    {/* Existing feedback */}
                    {(submission.feedback?.length ?? 0) > 0 && (
                      <div className="space-y-2">
                        <p className="text-xs font-medium text-slate-600">
                          Previous Feedback:
                        </p>

                        {submission.feedback.map((fb) => (
                          <div
                            key={fb.id}
                            className="bg-amber-50 border border-amber-100 rounded-lg p-3.5"
                          >
                            <div className="flex items-center justify-between mb-1.5 flex-wrap gap-2">
                              <StatusBadge status={fb.statusGiven} />
                              <span className="text-xs text-slate-400">
                                {formatDate(fb.createdAt)}
                              </span>
                            </div>

                            <p className="text-xs text-amber-900 leading-relaxed">
                              {fb.comments}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Feedback form toggle */}
                    {canGiveFeedback(submission.status) && (
                      <>
                        {!isFeedbackOpen ? (
                          <button
                            type="button"
                            onClick={() => {
                              setOpenFeedbackId(submission.id);
                              setError(null);
                            }}
                            className="text-sm text-indigo-600 font-medium hover:text-indigo-800 transition-colors"
                          >
                            + Provide Feedback
                          </button>
                        ) : (
                          <div className="space-y-3">
                            <FeedbackBox
                              onSubmit={(data) =>
                                handlePostFeedback(submission.id, data)
                              }
                              onCancel={() => setOpenFeedbackId(null)}
                              loading={feedbackLoading}
                            />
                          </div>
                        )}
                      </>
                    )}

                    {/* Accepted lock message */}
                    {submission.status === "accepted" && (
                      <p className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-100 rounded-lg px-3 py-2">
                        ✓ This milestone has been accepted. No further feedback
                        is required.
                      </p>
                    )}
                  </div>
                )}
              </div>
            );
          })}

        {/* Info footer */}
        {!loading && submissions.length > 0 && (
          <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-5">
            <div className="flex items-start gap-3">
              <CheckSquare
                size={16}
                className="text-indigo-500 flex-shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <p className="text-indigo-700 text-xs leading-relaxed">
                You can review submissions with status{" "}
                <strong>Submitted</strong>, <strong>Late</strong>, or{" "}
                <strong>Needs Improvement</strong>. Once you mark a milestone as{" "}
                <strong>Accepted</strong>, the student cannot resubmit it.
              </p>
            </div>
          </div>
        )}
      </div>
    </RoleBasedLayout>
  );
};

export default SupervisorMilestonesPage;
