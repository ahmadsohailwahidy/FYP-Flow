/**
 * DashboardCard — reusable summary/metric card for role dashboards.
 *
 * @param {string} title - Card title
 * @param {string|number} value - Main metric to display prominently
 * @param {string} [description] - Supporting description text
 * @param {React.ComponentType} [icon] - Lucide icon component
 * @param {string} [iconColor] - Tailwind classes for icon container background + color
 * @param {string} [badge] - Optional top-right badge label (e.g. "Phase 4")
 * @param {boolean} [comingSoon] - If true, applies a muted opacity to signal unavailability
 */
const DashboardCard = ({
  title,
  value,
  description,
  icon: Icon,
  iconColor = "bg-indigo-100 text-indigo-600",
  badge,
  comingSoon = false,
}) => {
  return (
    <div
      className={[
        "bg-white rounded-xl shadow-sm border border-slate-200 p-5",
        "transition-all duration-200",
        comingSoon ? "opacity-70" : "hover:shadow-md hover:-translate-y-0.5",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {/* Top row: icon + optional badge */}
      <div className="flex items-start justify-between mb-4">
        {Icon && (
          <div
            className={`w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 ${iconColor}`}
          >
            <Icon size={20} aria-hidden="true" />
          </div>
        )}
        {badge && (
          <span className="text-xs font-medium bg-slate-100 text-slate-500 px-2 py-0.5 rounded-full ml-auto">
            {badge}
          </span>
        )}
      </div>

      {/* Value */}
      <div className="mb-0.5">
        <span className="text-2xl font-bold text-slate-800">{value}</span>
      </div>

      {/* Title */}
      <p className="text-sm font-semibold text-slate-600 mb-1">{title}</p>

      {/* Description */}
      {description && (
        <p className="text-xs text-slate-400 leading-relaxed">{description}</p>
      )}
    </div>
  );
};

export default DashboardCard;
