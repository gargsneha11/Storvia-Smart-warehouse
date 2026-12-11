const PADDING_MAP = {
  none: "",
  sm: "p-4 sm:p-5",
  md: "p-5 sm:p-6",
  lg: "p-6 sm:p-7",
};

/**
 * Surface container card used across dashboards, forms, and analytics panels.
 */
export default function Card({
  children,
  padding = "lg",
  hoverable = false,
  className = "",
  ...props
}) {
  const padCls = PADDING_MAP[padding] ?? PADDING_MAP.lg;

  return (
    <div
      className={[
        "bg-white border border-slate-200 rounded-2xl shadow-card",
        hoverable
          ? "transition-all duration-200 hover:-translate-y-0.5 hover:shadow-card-hover hover:border-amber-200"
          : "",
        padCls,
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...props}
    >
      {children}
    </div>
  );
}
