const SPINNER_SIZES = {
  sm: "w-4 h-4",
  md: "w-7 h-7",
  lg: "w-10 h-10",
};

/**
 * Centered loading spinner with optional message.
 */
export default function Loader({
  label = "Loading...",
  size = "md",
  className = "",
}) {
  const sizeCls = SPINNER_SIZES[size] || SPINNER_SIZES.md;

  return (
    <div
      className={`flex flex-col items-center justify-center gap-3 py-12 text-slate-600 ${className}`}
      role="status"
      aria-live="polite"
    >
      <svg
        className={`${sizeCls} animate-spin text-accent`}
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
      >
        <circle
          className="opacity-25"
          cx="12"
          cy="12"
          r="10"
          stroke="currentColor"
          strokeWidth="3.5"
        />
        <path
          className="opacity-90"
          fill="currentColor"
          d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
        />
      </svg>
      {label && <p className="text-sm font-medium text-slate-500">{label}</p>}
    </div>
  );
}
