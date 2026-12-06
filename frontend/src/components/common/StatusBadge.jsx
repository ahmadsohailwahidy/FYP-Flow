/**
 * StatusBadge — color-coded badge for system status values.
 *
 * Covers: not_submitted, submitted, late, accepted, needs_improvement
 * Also covers generic states: active, inactive, draft, approved, rejected
 */
const STATUS_CONFIG = {
  not_submitted: {
    label: "Not Submitted",
    classes: "bg-slate-100 text-slate-500 border-slate-200",
  },
  submitted: {
    label: "Submitted",
    classes: "bg-blue-100 text-blue-700 border-blue-200",
  },
  resubmitted: {
    label: "Resubmitted",
    classes: "bg-blue-100 text-blue-700 border-blue-200",
  },
  revision_requested: {
    label: "Revision Requested",
    classes: "bg-orange-100 text-orange-700 border-orange-200",
  },
  completed: {
    label: "Completed",
    classes: "bg-indigo-100 text-indigo-700 border-indigo-200",
  },
  submitted_late: {
    label: "Submitted Late",
    classes: "bg-orange-100 text-orange-700 border-orange-200",
  },
  late: {
    label: "Late",
    classes: "bg-orange-100 text-orange-700 border-orange-200",
  },
  accepted: {
    label: "Accepted",
    classes: "bg-emerald-100 text-emerald-700 border-emerald-200",
  },
  needs_improvement: {
    label: "Needs Improvement",
    classes: "bg-amber-100 text-amber-700 border-amber-200",
  },
  // Generic
  active: {
    label: "Active",
    classes: "bg-emerald-100 text-emerald-700 border-emerald-200",
  },
  inactive: {
    label: "Inactive",
    classes: "bg-slate-100 text-slate-500 border-slate-200",
  },
  draft: {
    label: "Draft",
    classes: "bg-slate-100 text-slate-600 border-slate-200",
  },
  approved: {
    label: "Approved",
    classes: "bg-emerald-100 text-emerald-700 border-emerald-200",
  },
  rejected: {
    label: "Rejected",
    classes: "bg-rose-100 text-rose-700 border-rose-200",
  },
  pending: {
    label: "Pending",
    classes: "bg-blue-100 text-blue-700 border-blue-200",
  },

  // Phase 8 — Presentation Schedule statuses
  published: {
    label: "Published",
    classes: "bg-emerald-100 text-emerald-700 border-emerald-200",
  },
  cancelled: {
    label: "Cancelled",
    classes: "bg-rose-100 text-rose-700 border-rose-200",
  },
};

const StatusBadge = ({ status, className = "" }) => {
  const config = STATUS_CONFIG[status] || {
    label: status || "Unknown",
    classes: "bg-slate-100 text-slate-600 border-slate-200",
  };

  return (
    <span
      className={`inline-flex items-center text-xs font-semibold px-2.5 py-0.5 rounded-full border whitespace-nowrap ${config.classes} ${className}`}
    >
      {config.label}
    </span>
  );
};

export default StatusBadge;
