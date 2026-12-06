import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import {
  ArrowLeft,
  ClipboardList,
  BarChart2,
  CheckCircle2,
} from "lucide-react";
import RoleBasedLayout from "../../components/common/RoleBasedLayout";
import RubricScoreForm from "../../components/forms/RubricScoreForm";
import ConfirmModal from "../../components/common/ConfirmModal";
import StatusBadge from "../../components/common/StatusBadge";
import Button from "../../components/ui/Button";
import Alert from "../../components/ui/Alert";
import {
  getEvaluationById,
  saveEvaluationScores,
  submitEvaluation,
} from "../../services/evaluation.service";

const formatDate = (dateStr) => {
  if (!dateStr) return "—";
  return new Date(dateStr).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

/**
 * EvaluationFormPage — /evaluator/evaluations/:id
 * Phase 7 — Evaluator scores criteria, saves progress, and submits.
 */
const EvaluationFormPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [evaluation, setEvaluation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  // ── Score state — fully controlled, owned by this page ───────────────
  // scoreMap: { [criterionId]: { score: string, comments: string } }
  const [scoreMap, setScoreMap] = useState({});
  const [remarks, setRemarks] = useState("");

  // Action states
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [showConfirmSubmit, setShowConfirmSubmit] = useState(false);

  // ── Load evaluation ───────────────────────────────────────────────────
  const loadEvaluation = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getEvaluationById(id);
      setEvaluation(data);
      setRemarks(data.remarks || "");

      // Initialize scoreMap from existing scores
      if (data.scores?.length > 0) {
        const map = {};
        data.scores.forEach((s) => {
          map[s.rubricCriterionId] = {
            score:
              s.score !== null && s.score !== undefined
                ? parseFloat(s.score).toString()
                : "",
            comments: s.comments || "",
          };
        });
        setScoreMap(map);
      }
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to load evaluation details.",
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadEvaluation();
  }, [loadEvaluation]);

  const isSubmitted = evaluation?.status === "submitted";
  const criteria = evaluation?.rubric?.criteria || [];

  // ── Handle score changes from RubricScoreForm ─────────────────────────
  const handleScoreChange = (criterionId, field, value) => {
    setScoreMap((prev) => ({
      ...prev,
      [criterionId]: {
        ...prev[criterionId],
        [field]: value,
      },
    }));
  };

  // ── Build payload for API ─────────────────────────────────────────────
  const buildScoresPayload = () => {
    return Object.entries(scoreMap)
      .filter(([, val]) => val.score !== "" && !isNaN(parseFloat(val.score)))
      .map(([criterionId, val]) => ({
        rubric_criterion_id: parseInt(criterionId, 10),
        score: parseFloat(val.score),
        ...(val.comments?.trim() && { comments: val.comments.trim() }),
      }));
  };

  // ── Client-side validation before submit ──────────────────────────────
  const validateAll = () => {
    for (const criterion of criteria) {
      const entry = scoreMap[criterion.id];
      if (!entry || entry.score === "" || entry.score === null) {
        return `Please enter a score for "${criterion.criterionName}".`;
      }
      const score = parseFloat(entry.score);
      if (isNaN(score) || score < 0) {
        return `Score for "${criterion.criterionName}" must be 0 or greater.`;
      }
      if (score > parseFloat(criterion.maxScore)) {
        return `Score for "${criterion.criterionName}" must not exceed ${parseFloat(criterion.maxScore)}.`;
      }
    }
    return null;
  };

  // ── Save scores (draft mode) ──────────────────────────────────────────
  const handleSave = async () => {
    const scores = buildScoresPayload();
    if (scores.length === 0) {
      setError("Please enter at least one score before saving.");
      return;
    }

    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      await saveEvaluationScores(id, {
        scores,
        remarks: remarks.trim() || null,
      });
      setSuccess(
        "Scores saved successfully. You can continue editing and submit when ready.",
      );
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save scores.");
    } finally {
      setSaving(false);
    }
  };

  // ── Submit evaluation (final) ─────────────────────────────────────────
  const handleSubmit = async () => {
    setShowConfirmSubmit(false);
    setError(null);
    setSuccess(null);

    // Client-side pre-validation
    const validationErr = validateAll();
    if (validationErr) {
      setError(validationErr);
      return;
    }

    setSubmitting(true);
    try {
      // Save the latest scores first to ensure backend has all data
      const scores = buildScoresPayload();
      await saveEvaluationScores(id, {
        scores,
        remarks: remarks.trim() || null,
      });

      // Then submit
      const submitted = await submitEvaluation(id);
      setEvaluation(submitted);
      setSuccess(
        `Evaluation submitted successfully! Total score: ${parseFloat(submitted.totalScore).toFixed(2)}`,
      );
    } catch (err) {
      setError(err.response?.data?.message || "Failed to submit evaluation.");
    } finally {
      setSubmitting(false);
    }
  };

  // ── Loading state ─────────────────────────────────────────────────────
  if (loading) {
    return (
      <RoleBasedLayout>
        <div className="flex items-center justify-center py-24">
          <div className="w-10 h-10 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin" />
        </div>
      </RoleBasedLayout>
    );
  }

  if (error && !evaluation) {
    return (
      <RoleBasedLayout>
        <div className="max-w-3xl mx-auto space-y-4">
          <Link
            to="/evaluator/evaluations"
            className="inline-flex items-center gap-1.5 text-xs text-indigo-600 hover:text-indigo-800 transition-colors"
          >
            <ArrowLeft size={12} />
            Back to Evaluations
          </Link>
          <Alert variant="error" message={error} />
        </div>
      </RoleBasedLayout>
    );
  }

  return (
    <RoleBasedLayout>
      <div className="max-w-3xl mx-auto space-y-6">
        {/* ── Back link ────────────────────────────────────────────────── */}
        <div>
          <Link
            to="/evaluator/evaluations"
            className="inline-flex items-center gap-1.5 text-xs text-indigo-600 hover:text-indigo-800 mb-3 transition-colors"
          >
            <ArrowLeft size={12} aria-hidden="true" />
            Back to Evaluations
          </Link>
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div>
              <h1 className="text-2xl font-bold text-slate-800">
                Evaluation Form
              </h1>
              <p className="text-slate-500 mt-1 text-sm">
                Score each criterion based on the project deliverables.
              </p>
            </div>
            <StatusBadge status={evaluation?.status} />
          </div>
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

        {/* ── Submitted banner ─────────────────────────────────────────── */}
        {isSubmitted && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-5">
            <div className="flex items-center gap-4 flex-wrap">
              <div className="flex items-center gap-2">
                <CheckCircle2
                  size={22}
                  className="text-emerald-600"
                  aria-hidden="true"
                />
                <div>
                  <p className="font-semibold text-emerald-800 text-sm">
                    Evaluation Submitted
                  </p>
                  <p className="text-emerald-600 text-xs mt-0.5">
                    Submitted on {formatDate(evaluation?.submittedAt)}
                  </p>
                </div>
              </div>
              {evaluation?.totalScore !== null &&
                evaluation?.totalScore !== undefined && (
                  <div className="ml-auto flex items-center gap-2 bg-white border border-emerald-200 rounded-lg px-4 py-2">
                    <BarChart2
                      size={18}
                      className="text-indigo-600"
                      aria-hidden="true"
                    />
                    <div>
                      <p className="text-xs text-slate-500">Total Score</p>
                      <p className="font-bold text-indigo-700 text-lg leading-tight">
                        {parseFloat(evaluation.totalScore).toFixed(2)}
                      </p>
                    </div>
                  </div>
                )}
            </div>
          </div>
        )}

        {/* ── Project Info ─────────────────────────────────────────────── */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
          <div className="flex items-center gap-2 mb-3">
            <ClipboardList
              size={16}
              className="text-slate-500"
              aria-hidden="true"
            />
            <h2 className="font-semibold text-slate-800 text-sm">
              Project Information
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <p className="text-xs text-slate-500 mb-0.5">Project Title</p>
              <p className="text-sm font-semibold text-slate-800">
                {evaluation?.project?.title || "—"}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500 mb-0.5">Category</p>
              <p className="text-sm text-slate-700">
                {evaluation?.project?.category || "—"}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500 mb-0.5">Student</p>
              <p className="text-sm text-slate-700">
                {evaluation?.project?.creator?.fullName || "—"}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500 mb-0.5">Rubric</p>
              <p className="text-sm font-medium text-indigo-700">
                {evaluation?.rubric?.name || "—"}
              </p>
            </div>
          </div>
        </div>

        {/* ── Rubric scoring ───────────────────────────────────────────── */}
        <div>
          <div className="flex items-center gap-2 mb-4">
            <h2 className="font-semibold text-slate-800 text-sm">
              Scoring Criteria
            </h2>
            <span className="text-xs text-slate-400">
              ({criteria.length} criterion{criteria.length !== 1 ? "ia" : ""})
            </span>
            {!isSubmitted && (
              <span className="ml-auto text-xs text-slate-400">
                * required fields
              </span>
            )}
          </div>

          <RubricScoreForm
            criteria={criteria}
            scoreMap={scoreMap}
            onScoreChange={handleScoreChange}
            disabled={isSubmitted}
          />
        </div>

        {/* ── Remarks ──────────────────────────────────────────────────── */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
          <label className="block text-sm font-semibold text-slate-800 mb-1.5">
            Overall Remarks{" "}
            <span className="font-normal text-slate-400">(optional)</span>
          </label>
          <p className="text-xs text-slate-400 mb-3">
            Add a general summary or overall impression of the project.
          </p>
          <textarea
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
            disabled={isSubmitted}
            placeholder="Write your overall evaluation remarks here..."
            rows={4}
            className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-none disabled:opacity-60 disabled:bg-slate-50"
          />
        </div>

        {/* ── Actions ──────────────────────────────────────────────────── */}
        {!isSubmitted && (
          <div className="flex flex-wrap gap-3 pb-4">
            <Button
              variant="secondary"
              onClick={handleSave}
              loading={saving}
              disabled={saving || submitting}
            >
              Save Progress
            </Button>
            <Button
              onClick={() => {
                const err = validateAll();
                if (err) {
                  setError(err);
                  return;
                }
                setShowConfirmSubmit(true);
              }}
              loading={submitting}
              disabled={saving || submitting || criteria.length === 0}
            >
              Submit Evaluation
            </Button>
            <p className="w-full text-xs text-slate-400">
              You can save your progress multiple times. Once you submit, your
              scores are final and cannot be changed.
            </p>
          </div>
        )}
      </div>

      {/* ── Submit Confirm Modal ─────────────────────────────────────── */}
      <ConfirmModal
        isOpen={showConfirmSubmit}
        title="Submit Evaluation"
        message="Once submitted, your scores will be locked and cannot be changed. Are you sure all scores are correct and you are ready to submit?"
        confirmLabel="Yes, Submit"
        cancelLabel="Cancel"
        confirmVariant="primary"
        onConfirm={handleSubmit}
        onCancel={() => setShowConfirmSubmit(false)}
        loading={submitting}
      />
    </RoleBasedLayout>
  );
};

export default EvaluationFormPage;
