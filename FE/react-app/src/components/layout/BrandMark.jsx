/**
 * 4-square Storvia brand emblem.
 */
export default function BrandMark({ className = "w-8 h-8" }) {
  return (
    <span
      className={`inline-flex items-center justify-center rounded-lg bg-accent text-primary-dark shrink-0 shadow-xs ${className}`}
    >
      <svg
        className="w-4.5 h-4.5 block"
        viewBox="0 0 18 18"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <rect x="1" y="1" width="7" height="7" rx="1.5" fill="currentColor" />
        <rect x="10" y="1" width="7" height="7" rx="1.5" fill="currentColor" />
        <rect x="1" y="10" width="7" height="7" rx="1.5" fill="currentColor" />
        <rect x="10" y="10" width="7" height="7" rx="1.5" fill="currentColor" />
      </svg>
    </span>
  );
}
