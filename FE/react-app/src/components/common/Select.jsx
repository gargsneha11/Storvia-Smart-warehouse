/**
 * Consistent select dropdown matching Storvia Input styling.
 */
export default function Select({
  label,
  id,
  name,
  error,
  hint,
  options,
  placeholder,
  children,
  className = "",
  selectClassName = "",
  required = false,
  ...props
}) {
  const fieldId = id || name;

  return (
    <div className={`flex flex-col ${className}`}>
      {label && (
        <label
          htmlFor={fieldId}
          className="mb-1.5 text-[13px] font-bold text-primary"
        >
          {label}
          {required && <span className="text-danger ml-0.5">*</span>}
        </label>
      )}
      <select
        id={fieldId}
        name={name}
        required={required}
        className={[
          "w-full h-11 px-3.5 rounded-lg border text-sm text-primary bg-white transition-all duration-150",
          "focus:outline-none focus:ring-3",
          error
            ? "border-danger focus:border-danger focus:ring-danger/20"
            : "border-slate-300 hover:border-slate-400 focus:border-accent focus:ring-accent/20",
          selectClassName,
        ]
          .filter(Boolean)
          .join(" ")}
        {...props}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {options
          ? options.map((opt) =>
              typeof opt === "object" ? (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ) : (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              )
            )
          : children}
      </select>
      {hint && !error && (
        <p className="mt-1 text-xs text-slate-500">{hint}</p>
      )}
      {error && (
        <p className="mt-1 text-xs font-medium text-danger">{error}</p>
      )}
    </div>
  );
}
