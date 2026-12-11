const VARIANT_CLASSES = {
  primary:
    "bg-accent text-amber-950 border border-accent-hover shadow-sm hover:bg-accent-hover hover:text-white hover:-translate-y-px hover:shadow-md focus-visible:ring-accent/40",
  secondary:
    "bg-white text-primary border border-slate-300 shadow-xs hover:border-accent hover:bg-accent-subtle hover:text-accent-text hover:-translate-y-px focus-visible:ring-accent/30",
  navy:
    "bg-primary text-white border border-primary-light shadow-sm hover:bg-primary-light hover:-translate-y-px focus-visible:ring-primary/40",
  subtle:
    "bg-slate-100 text-slate-700 border border-slate-200 hover:bg-slate-200/80 hover:text-primary focus-visible:ring-slate-400/30",
  danger:
    "bg-red-50 text-red-800 border border-red-300 hover:bg-danger hover:text-white hover:border-danger focus-visible:ring-danger/40",
  warningSoft:
    "bg-amber-100 text-amber-900 border border-amber-200 hover:bg-accent hover:text-amber-950 focus-visible:ring-accent/40",
  ghost:
    "bg-transparent text-slate-600 border border-transparent hover:bg-slate-100 hover:text-primary focus-visible:ring-slate-400/30",
};

const SIZE_CLASSES = {
  xs: "h-7 px-2.5 text-xs rounded-md gap-1",
  sm: "h-9 px-3.5 text-xs rounded-md gap-1.5",
  md: "h-11 px-5 text-sm rounded-lg gap-2",
  lg: "h-12 px-6 text-base rounded-lg gap-2",
};

/**
 * Reusable action button following the Storvia design system.
 */
export default function Button({
  children,
  variant = "primary",
  size = "md",
  type = "button",
  fullWidth = false,
  loading = false,
  disabled = false,
  className = "",
  ...props
}) {
  const isDisabled = disabled || loading;
  const variantCls = VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary;
  const sizeCls = SIZE_CLASSES[size] || SIZE_CLASSES.md;

  return (
    <button
      type={type}
      disabled={isDisabled}
      className={[
        "inline-flex items-center justify-center font-bold whitespace-nowrap cursor-pointer select-none transition-all duration-150",
        "focus-visible:outline-none focus-visible:ring-3",
        "disabled:opacity-60 disabled:cursor-not-allowed disabled:transform-none",
        variantCls,
        sizeCls,
        fullWidth ? "w-full" : "w-auto",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...props}
    >
      {loading && (
        <svg
          className="w-4 h-4 animate-spin shrink-0"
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
            strokeWidth="4"
          />
          <path
            className="opacity-75"
            fill="currentColor"
            d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
          />
        </svg>
      )}
      {children}
    </button>
  );
}
