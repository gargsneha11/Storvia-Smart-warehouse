/**
 * Dashed empty-state container for tables, lists, and dashboard widgets.
 */
export default function EmptyState({
  icon,
  title,
  description,
  action,
  className = "",
}) {
  return (
    <div
      className={`flex flex-col items-center justify-center text-center bg-slate-50 border border-dashed border-slate-300 rounded-xl px-6 py-8 ${className}`}
    >
      {icon && (
        <div className="mb-2.5 text-2xl leading-none" aria-hidden="true">
          {icon}
        </div>
      )}
      {title && (
        <strong className="text-sm font-bold text-primary">{title}</strong>
      )}
      {description && (
        <p className="mt-1 text-xs sm:text-sm text-slate-500 max-w-md">
          {description}
        </p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
