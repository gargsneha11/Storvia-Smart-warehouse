const BADGE_VARIANTS = {
  neutral: "bg-slate-100 text-slate-700 border-slate-200",
  amber: "bg-amber-50 text-amber-800 border-amber-200",
  warning: "bg-amber-50 text-amber-800 border-amber-200",
  success: "bg-emerald-50 text-emerald-800 border-emerald-200",
  danger: "bg-red-50 text-red-800 border-red-200",
  info: "bg-sky-50 text-sky-800 border-sky-200",
  purple: "bg-violet-50 text-violet-800 border-violet-200",
  fuchsia: "bg-purple-50 text-purple-800 border-purple-200",
};

const BADGE_SIZES = {
  xs: "px-2 py-0.5 text-[10px] tracking-wider",
  sm: "px-2.5 py-0.5 text-[11px] tracking-wide",
  md: "px-3 py-1 text-xs tracking-wide",
};

/**
 * Status pill / category badge component.
 */
export default function Badge({
  children,
  variant = "neutral",
  size = "sm",
  uppercase = true,
  rounded = "full",
  className = "",
}) {
  const variantCls = BADGE_VARIANTS[variant] || BADGE_VARIANTS.neutral;
  const sizeCls = BADGE_SIZES[size] || BADGE_SIZES.sm;
  const radiusCls = rounded === "md" ? "rounded-md" : "rounded-full";

  return (
    <span
      className={[
        "inline-flex items-center gap-1.5 font-bold border whitespace-nowrap",
        uppercase ? "uppercase" : "",
        variantCls,
        sizeCls,
        radiusCls,
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {children}
    </span>
  );
}
