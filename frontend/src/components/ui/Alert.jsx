/**
 * Alert component for feedback messages.
 *
 * @param {'error'|'success'|'warning'|'info'} variant
 * @param {string} message - Message to display
 * @param {function} [onDismiss] - Called when the user clicks the dismiss button
 */
const ALERT_STYLES = {
  error: {
    container: "bg-rose-50 border-rose-200 text-rose-800",
    iconPath:
      "M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z",
    iconColor: "text-rose-500",
  },
  success: {
    container: "bg-emerald-50 border-emerald-200 text-emerald-800",
    iconPath:
      "M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z",
    iconColor: "text-emerald-500",
  },
  warning: {
    container: "bg-amber-50 border-amber-200 text-amber-800",
    iconPath:
      "M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z",
    iconColor: "text-amber-500",
  },
  info: {
    container: "bg-blue-50 border-blue-200 text-blue-800",
    iconPath:
      "M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z",
    iconColor: "text-blue-500",
  },
};

const Alert = ({ variant = "error", message, onDismiss, className = "" }) => {
  if (!message) return null;

  const styles = ALERT_STYLES[variant] ?? ALERT_STYLES.error;

  return (
    <div
      role="alert"
      className={`rounded-lg border p-3.5 flex items-start gap-3 ${styles.container} ${className}`}
    >
      {/* Variant icon */}
      <svg
        xmlns="http://www.w3.org/2000/svg"
        className={`h-5 w-5 flex-shrink-0 mt-px ${styles.iconColor}`}
        viewBox="0 0 20 20"
        fill="currentColor"
        aria-hidden="true"
      >
        <path fillRule="evenodd" d={styles.iconPath} clipRule="evenodd" />
      </svg>

      {/* Message */}
      <p className="text-sm flex-1 leading-relaxed">{message}</p>

      {/* Optional dismiss button */}
      {onDismiss && (
        <button
          onClick={onDismiss}
          className="flex-shrink-0 opacity-60 hover:opacity-100 transition-opacity ml-1"
          aria-label="Dismiss alert"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-4 w-4"
            viewBox="0 0 20 20"
            fill="currentColor"
            aria-hidden="true"
          >
            <path
              fillRule="evenodd"
              d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
              clipRule="evenodd"
            />
          </svg>
        </button>
      )}
    </div>
  );
};

export default Alert;
