const ALERT_STYLES = {
  success: {
    container: "bg-emerald-50 border-emerald-200 border-l-4 border-l-success text-emerald-900",
    iconWrap: "bg-emerald-100 text-emerald-700",
    label: "Success",
  },
  error: {
    container: "bg-red-50 border-red-200 border-l-4 border-l-danger text-red-900",
    iconWrap: "bg-red-100 text-red-700",
    label: "Error",
  },
  danger: {
    container: "bg-red-50 border-red-200 border-l-4 border-l-danger text-red-900",
    iconWrap: "bg-red-100 text-red-700",
    label: "Alert",
  },
  warning: {
    container: "bg-amber-50 border-amber-200 border-l-4 border-l-warning text-amber-900",
    iconWrap: "bg-amber-100 text-amber-700",
    label: "Warning",
  },
  info: {
    container: "bg-sky-50 border-sky-200 border-l-4 border-l-info text-sky-900",
    iconWrap: "bg-sky-100 text-sky-700",
    label: "Info",
  },
};

function AlertIcon({ type }) {
  if (type === "success") {
    return (
      <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
        <path
          fillRule="evenodd"
          d="M16.704 5.29a1 1 0 010 1.42l-7.25 7.25a1 1 0 01-1.415 0l-3.25-3.25a1 1 0 111.414-1.42l2.543 2.544 6.543-6.544a1 1 0 011.415 0z"
          clipRule="evenodd"
        />
      </svg>
    );
  }
  if (type === "error" || type === "danger") {
    return (
      <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
        <path
          fillRule="evenodd"
          d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-11a1 1 0 10-2 0v4a1 1 0 102 0V7zm-1 8a1.25 1.25 0 100-2.5 1.25 1.25 0 000 2.5z"
          clipRule="evenodd"
        />
      </svg>
    );
  }
  return (
    <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
      <path
        fillRule="evenodd"
        d="M8.485 2.495c.673-1.167 2.357-1.167 3.03 0l6.28 10.875c.673 1.167-.17 2.625-1.516 2.625H3.72c-1.347 0-2.189-1.458-1.515-2.625L8.485 2.495zM10 6a1 1 0 011 1v3a1 1 0 11-2 0V7a1 1 0 011-1zm0 8a1.25 1.25 0 100-2.5 1.25 1.25 0 000 2.5z"
        clipRule="evenodd"
      />
    </svg>
  );
}

/**
 * Inline notification banner with severity styling and optional dismiss button.
 */
export default function AlertBanner({ msg, type = "warning", onClose, className = "" }) {
  if (!msg) return null;
  const s = ALERT_STYLES[type] || ALERT_STYLES.warning;

  return (
    <div
      role="alert"
      className={`flex items-start gap-3 px-4 py-3 mb-5 rounded-xl border shadow-xs animate-toast-enter ${s.container} ${className}`}
    >
      <span
        className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${s.iconWrap}`}
      >
        <AlertIcon type={type} />
      </span>
      <p className="flex-1 text-sm font-medium leading-relaxed pt-0.5">{msg}</p>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Dismiss notification"
          className="w-6 h-6 rounded-md flex items-center justify-center text-current/60 hover:text-current hover:bg-black/5 cursor-pointer shrink-0"
        >
          ×
        </button>
      )}
    </div>
  );
}
