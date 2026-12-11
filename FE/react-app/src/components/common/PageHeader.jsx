import Badge from "./Badge";

/**
 * Consistent page intro header with category pill, heading, subtitle, and optional actions.
 */
export default function PageHeader({ label, title, description, actions }) {
  return (
    <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {label && (
          <Badge variant="amber" size="xs" rounded="md" className="mb-2">
            {label}
          </Badge>
        )}
        <h2 className="text-2xl sm:text-[28px] font-extrabold text-primary tracking-tight leading-tight">
          {title}
        </h2>
        {description && (
          <p className="mt-1.5 text-sm sm:text-[15px] text-slate-600 max-w-2xl">
            {description}
          </p>
        )}
      </div>
      {actions && <div className="flex items-center gap-2.5 shrink-0">{actions}</div>}
    </div>
  );
}
