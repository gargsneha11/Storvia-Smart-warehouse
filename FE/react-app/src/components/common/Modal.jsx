import { useEffect } from "react";

/**
 * Accessible modal dialog with backdrop blur and Escape-to-close support.
 */
export default function Modal({
  isOpen,
  onClose,
  title,
  subtitle,
  children,
  maxWidth = "max-w-lg",
}) {
  useEffect(() => {
    if (!isOpen) return;
    function handleKey(e) {
      if (e.key === "Escape") onClose?.();
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-900/65 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div
        className={`relative w-full ${maxWidth} bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-modal animate-modal-pop max-h-[90vh] overflow-y-auto`}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-100 text-slate-600 hover:bg-red-100 hover:text-danger flex items-center justify-center text-lg font-bold transition-colors cursor-pointer"
        >
          ×
        </button>

        {(title || subtitle) && (
          <div className="mb-5 pr-8">
            {title && (
              <h2 className="text-xl font-extrabold text-primary tracking-tight">
                {title}
              </h2>
            )}
            {subtitle && (
              <p className="mt-1 text-sm text-slate-600">{subtitle}</p>
            )}
          </div>
        )}

        {children}
      </div>
    </div>
  );
}
