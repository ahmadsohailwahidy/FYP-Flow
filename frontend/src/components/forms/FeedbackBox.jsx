import { useState } from "react";
import { CheckCircle2, AlertCircle } from "lucide-react";
import Button from "../ui/Button";
import Alert from "../ui/Alert";

/**
 * FeedbackBox — supervisor feedback form.
 *
 * @param {function}  onSubmit  - Called with { comments, status_given }
 * @param {function}  onCancel
 * @param {boolean}   loading
 * @param {string}    error     - Backend error message to display
 */
const FeedbackBox = ({ onSubmit, onCancel, loading = false, error = null }) => {
  const [comments, setComments] = useState("");
  const [statusGiven, setStatusGiven] = useState("");
  const [localError, setLocalError] = useState("");

  const DECISIONS = [
    {
      value: "accepted",
      label: "Accept",
      description: "Milestone meets requirements",
      icon: CheckCircle2,
      activeClasses: "border-emerald-500 bg-emerald-50 text-emerald-800",
      inactiveClasses:
        "border-slate-200 hover:border-emerald-300 text-slate-600",
    },
    {
      value: "needs_improvement",
      label: "Needs Improvement",
      description: "Revisions required",
      icon: AlertCircle,
      activeClasses: "border-amber-500 bg-amber-50 text-amber-800",
      inactiveClasses: "border-slate-200 hover:border-amber-300 text-slate-600",
    },
  ];

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!statusGiven) {
      setLocalError("Please select a review decision.");
      return;
    }
    if (!comments.trim()) {
      setLocalError("Feedback comments are required.");
      return;
    }
    setLocalError("");
    onSubmit({ comments: comments.trim(), status_given: statusGiven });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {(localError || error) && (
        <Alert
          variant="error"
          message={localError || error}
          onDismiss={() => setLocalError("")}
        />
      )}

      {/* Decision selector */}
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-2">
          Review Decision <span className="text-rose-500">*</span>
        </label>
        <div className="grid grid-cols-2 gap-3">
          {DECISIONS.map((opt) => {
            const Icon = opt.icon;
            const isSelected = statusGiven === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  setStatusGiven(opt.value);
                  setLocalError("");
                }}
                className={`flex items-start gap-2 p-3 rounded-xl border-2 transition-all duration-150 text-left ${
                  isSelected ? opt.activeClasses : opt.inactiveClasses
                }`}
              >
                <Icon
                  size={16}
                  className="flex-shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div>
                  <p className="text-sm font-semibold">{opt.label}</p>
                  <p className="text-xs opacity-70 mt-0.5">{opt.description}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Comments textarea */}
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1.5">
          Feedback Comments <span className="text-rose-500">*</span>
        </label>
        <textarea
          value={comments}
          onChange={(e) => {
            setComments(e.target.value);
            if (localError) setLocalError("");
          }}
          rows={4}
          placeholder="Provide specific, actionable feedback to help the student understand your decision..."
          className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent hover:border-slate-400 transition-colors resize-y"
          disabled={loading}
        />
      </div>

      {/* Actions */}
      <div className="flex gap-3 justify-end">
        {onCancel && (
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            disabled={loading}
          >
            Cancel
          </Button>
        )}
        <Button type="submit" loading={loading}>
          Submit Feedback
        </Button>
      </div>
    </form>
  );
};

export default FeedbackBox;
