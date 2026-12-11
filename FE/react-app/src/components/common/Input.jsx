/**
 * Consistent form text/number/password input with label, hint, and error state.
 */
export default function Input({
  label,
  id,
  name,
  error,
  hint,
  className = "",
  inputClassName = "",
  required = false,
  readOnly = false,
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
      <input
        id={fieldId}
        name={name}
        required={required}
        readOnly={readOnly}
        className={[
          "w-full h-11 px-3.5 rounded-lg border text-sm text-primary bg-white placeholder:text-slate-400 transition-all duration-150",
          "focus:outline-none focus:ring-3",
          error
            ? "border-danger focus:border-danger focus:ring-danger/20"
            : "border-slate-300 hover:border-slate-400 focus:border-accent focus:ring-accent/20",
          readOnly ? "bg-slate-50 text-slate-600 cursor-default" : "",
          inputClassName,
        ]
          .filter(Boolean)
          .join(" ")}
        {...props}
      />
      {hint && !error && (
        <p className="mt-1 text-xs text-slate-500">{hint}</p>
      )}
      {error && (
        <p className="mt-1 text-xs font-medium text-danger">{error}</p>
      )}
    </div>
  );
}
