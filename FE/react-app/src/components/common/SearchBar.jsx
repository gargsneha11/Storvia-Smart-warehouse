/**
 * Search input with inline search icon and one-click clear button.
 */
export default function SearchBar({
  value,
  onChange,
  placeholder = "Search...",
  className = "",
}) {
  return (
    <div className={`relative w-full sm:w-80 ${className}`}>
      <svg
        className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
        viewBox="0 0 20 20"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        aria-hidden="true"
      >
        <circle cx="9" cy="9" r="6" />
        <path d="M13.5 13.5L17 17" strokeLinecap="round" />
      </svg>
      <input
        type="text"
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className="w-full h-10.5 pl-10 pr-9 rounded-lg border border-slate-300 bg-white text-sm text-primary placeholder:text-slate-400 transition-all duration-150 hover:border-slate-400 focus:outline-none focus:border-accent focus:ring-3 focus:ring-accent/20"
      />
      {value && (
        <button
          type="button"
          aria-label="Clear search"
          onClick={() => onChange({ target: { value: "" } })}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full text-slate-400 hover:text-primary hover:bg-slate-100 flex items-center justify-center text-sm cursor-pointer"
        >
          ×
        </button>
      )}
    </div>
  );
}
