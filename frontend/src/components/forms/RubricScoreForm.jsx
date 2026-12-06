import { useState } from "react";

/**
 * RubricScoreForm — per-criterion score inputs for an evaluation.
 *
 * Fully controlled: parent manages state via scoreMap + onScoreChange.
 *
 * @param {Array}    criteria       - Rubric criteria from backend
 * @param {Object}   scoreMap       - { [criterionId]: { score: string, comments: string } }
 * @param {function} onScoreChange  - (criterionId, field, value) => void
 * @param {boolean}  disabled       - True when evaluation is submitted (read-only)
 */
const RubricScoreForm = ({
  criteria = [],
  scoreMap = {},
  onScoreChange,
  disabled = false,
}) => {
  // Per-criterion score validation errors (client-side)
  const [scoreErrors, setScoreErrors] = useState({});

  const handleChange = (criterionId, field, value) => {
    if (onScoreChange) onScoreChange(criterionId, field, value);
    // Clear error when user starts typing
    if (field === "score" && scoreErrors[criterionId]) {
      setScoreErrors((prev) => ({ ...prev, [criterionId]: null }));
    }
  };

  const handleScoreBlur = (criterionId, value, maxScore) => {
    const num = parseFloat(value);
    let err = null;
    if (value !== "" && value !== null) {
      if (isNaN(num) || num < 0) {
        err = "Score must be 0 or greater.";
      } else if (num > parseFloat(maxScore)) {
        err = `Score cannot exceed ${parseFloat(maxScore)}.`;
      }
    }
    setScoreErrors((prev) => ({ ...prev, [criterionId]: err }));
  };

  if (!criteria.length) {
    return (
      <p className="text-sm text-slate-400 text-center py-8">
        No criteria defined for this rubric.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      {criteria.map((criterion, idx) => {
        const entry = scoreMap[criterion.id] || { score: "", comments: "" };
        const scoreErr = scoreErrors[criterion.id];
        const maxScore = parseFloat(criterion.maxScore);
        const weight = parseFloat(criterion.weight);

        return (
          <div
            key={criterion.id}
            className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden"
          >
            {/* ── Criterion header ──────────────────────────────── */}
            <div className="bg-slate-50 px-5 py-3.5 border-b border-slate-200">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3 flex-1 min-w-0">
                  <div className="w-7 h-7 bg-indigo-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <span className="text-indigo-700 font-bold text-xs">
                      {idx + 1}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <h4 className="font-semibold text-slate-800 text-sm leading-snug">
                      {criterion.criterionName}
                    </h4>
                    {criterion.description && (
                      <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                        {criterion.description}
                      </p>
                    )}
                  </div>
                </div>
                {/* Score meta */}
                <div className="text-right flex-shrink-0">
                  <p className="text-xs font-semibold text-slate-700">
                    Max: {maxScore}
                  </p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Weight: {weight}×
                  </p>
                  {entry.score !== "" &&
                    !isNaN(parseFloat(entry.score)) &&
                    !scoreErr && (
                      <p className="text-xs text-indigo-600 font-medium mt-0.5">
                        Weighted:{" "}
                        {(parseFloat(entry.score) * weight).toFixed(2)}
                      </p>
                    )}
                </div>
              </div>
            </div>

            {/* ── Score input area ──────────────────────────────── */}
            <div className="px-5 py-4 space-y-3">
              {/* Score */}
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Score{" "}
                  <span className="font-normal text-slate-400">
                    (0 – {maxScore})
                  </span>
                  {!disabled && <span className="text-rose-500 ml-0.5">*</span>}
                </label>
                <input
                  type="number"
                  min="0"
                  max={maxScore}
                  step="0.01"
                  value={entry.score}
                  onChange={(e) =>
                    handleChange(criterion.id, "score", e.target.value)
                  }
                  onBlur={(e) =>
                    handleScoreBlur(
                      criterion.id,
                      e.target.value,
                      criterion.maxScore,
                    )
                  }
                  disabled={disabled}
                  placeholder={`0 – ${maxScore}`}
                  className={[
                    "w-full max-w-xs border rounded-lg px-3.5 py-2 text-sm",
                    "focus:outline-none focus:ring-2 focus:border-transparent",
                    "disabled:opacity-60 disabled:cursor-not-allowed",
                    disabled
                      ? "bg-slate-50 text-slate-700 border-slate-200"
                      : "",
                    scoreErr
                      ? "border-rose-400 bg-rose-50 focus:ring-rose-400"
                      : "border-slate-300 bg-white focus:ring-indigo-500",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                />
                {scoreErr && (
                  <p className="mt-1.5 text-xs text-rose-600">{scoreErr}</p>
                )}
              </div>

              {/* Comments */}
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Comments{" "}
                  <span className="font-normal text-slate-400">(optional)</span>
                </label>
                <textarea
                  value={entry.comments}
                  onChange={(e) =>
                    handleChange(criterion.id, "comments", e.target.value)
                  }
                  disabled={disabled}
                  placeholder="Specific feedback for this criterion..."
                  rows={2}
                  className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-none disabled:opacity-60 disabled:bg-slate-50"
                />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default RubricScoreForm;
