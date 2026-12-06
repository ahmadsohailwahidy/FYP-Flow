/**
 * Reusable Input component with label, error message, and icon support.
 *
 * @param {string} label - Field label text
 * @param {string} [error] - Validation error message (shown below input)
 * @param {React.ComponentType} [leftIcon] - Lucide icon component for left side
 * @param {React.ReactNode} [rightElement] - Any element on the right (e.g. toggle button)
 */
const Input = ({
  label,
  error,
  leftIcon: LeftIcon,
  rightElement,
  id,
  className = "",
  ...props
}) => {
  // Auto-generate an id from the label if one is not provided
  const inputId =
    id || (label ? label.toLowerCase().replace(/\s+/g, "-") : undefined);

  return (
    <div className="w-full">
      {/* Label */}
      {label && (
        <label
          htmlFor={inputId}
          className="block text-sm font-medium text-slate-700 mb-1.5"
        >
          {label}
        </label>
      )}

      {/* Input + icon wrapper */}
      <div className="relative">
        {/* Left icon */}
        {LeftIcon && (
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
            <LeftIcon size={16} className="text-slate-400" aria-hidden="true" />
          </div>
        )}

        <input
          id={inputId}
          className={[
            "w-full rounded-lg border text-sm transition-all duration-150",
            "focus:outline-none focus:ring-2 focus:border-transparent",
            "placeholder-slate-400 text-slate-800",
            error
              ? "border-rose-400 bg-rose-50 focus:ring-rose-400"
              : "border-slate-300 bg-white hover:border-slate-400 focus:ring-indigo-500",
            LeftIcon ? "pl-10" : "pl-3.5",
            rightElement ? "pr-11" : "pr-3.5",
            "py-2.5",
            className,
          ]
            .filter(Boolean)
            .join(" ")}
          aria-invalid={!!error}
          aria-describedby={error ? `${inputId}-error` : undefined}
          {...props}
        />

        {/* Right element (e.g., password toggle) */}
        {rightElement && (
          <div className="absolute inset-y-0 right-0 pr-3 flex items-center">
            {rightElement}
          </div>
        )}
      </div>

      {/* Error message */}
      {error && (
        <p
          id={`${inputId}-error`}
          className="mt-1.5 text-xs text-rose-600 flex items-center gap-1"
          role="alert"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-3.5 w-3.5 flex-shrink-0"
            viewBox="0 0 20 20"
            fill="currentColor"
            aria-hidden="true"
          >
            <path
              fillRule="evenodd"
              d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
              clipRule="evenodd"
            />
          </svg>
          {error}
        </p>
      )}
    </div>
  );
};

export default Input;
