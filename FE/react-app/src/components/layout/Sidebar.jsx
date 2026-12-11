import { useEffect } from "react";
import { Link } from "react-router-dom";
import { APP_NAV_ITEMS } from "../../utils/navItems";
import BrandMark from "./BrandMark";
import { useAuth } from "../../hooks/useAuth";

function NavIcon({ itemKey }) {
  const cls = "w-4.5 h-4.5 shrink-0";
  switch (itemKey) {
    case "dashboard":
      return (
        <svg className={cls} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8">
          <rect x="3" y="3" width="6" height="6" rx="1.5" />
          <rect x="11" y="3" width="6" height="6" rx="1.5" />
          <rect x="3" y="11" width="6" height="6" rx="1.5" />
          <rect x="11" y="11" width="6" height="6" rx="1.5" />
        </svg>
      );
    case "products":
      return (
        <svg className={cls} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M3 6.5L10 3l7 3.5-7 3.5L3 6.5z" strokeLinejoin="round" />
          <path d="M3 6.5V14l7 3 7-3V6.5" strokeLinejoin="round" />
          <path d="M10 10v7" />
        </svg>
      );
    case "add-slots":
      return (
        <svg className={cls} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8">
          <rect x="3" y="3" width="14" height="14" rx="2.5" />
          <path d="M10 6.5v7M6.5 10h7" strokeLinecap="round" />
        </svg>
      );
    case "warehouse":
      return (
        <svg className={cls} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M3 8l7-4.5L17 8v9H3V8z" strokeLinejoin="round" />
          <path d="M7 17v-5h6v5" strokeLinejoin="round" />
        </svg>
      );
    case "analytics":
      return (
        <svg className={cls} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M4 16V10M10 16V4M16 16v-7" strokeLinecap="round" />
        </svg>
      );
    default:
      return null;
  }
}

/**
 * Responsive SaaS sidebar: persistent on lg+ screens, slide-over drawer on mobile/tablet.
 */
export default function Sidebar({ active, isOpen, onClose }) {
  const { user, logout } = useAuth();

  useEffect(() => {
    if (!isOpen) return;
    function handleKey(e) {
      if (e.key === "Escape") onClose?.();
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [isOpen, onClose]);

  const userDisplay = user?.name || user?.email || "User";
  const initial = userDisplay.charAt(0).toUpperCase();

  const sidebarContent = (
    <div className="flex flex-col h-full bg-primary text-white border-r border-slate-800 select-none">
      {/* Brand */}
      <div className="h-16 px-5 flex items-center justify-between border-b border-slate-800/90 shrink-0">
        <Link
          to="/"
          onClick={onClose}
          className="flex items-center gap-2.5 text-amber-100 hover:text-white transition-colors"
        >
          <BrandMark />
          <span className="text-xl font-extrabold tracking-tight">Storvia</span>
        </Link>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="lg:hidden w-8 h-8 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 flex items-center justify-center text-lg cursor-pointer"
          >
            ×
          </button>
        )}
      </div>

      {/* Navigation */}
      <div className="flex-1 overflow-y-auto px-3 py-5">
        <p className="px-3 mb-2.5 text-[10.5px] font-extrabold uppercase tracking-widest text-slate-400">
          Operations
        </p>
        <nav className="flex flex-col gap-1" aria-label="Main navigation">
          {APP_NAV_ITEMS.map((item) => {
            const isActive = active === item.key;
            return (
              <Link
                key={item.key}
                to={item.to}
                onClick={onClose}
                className={[
                  "flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-semibold transition-all duration-150 border",
                  isActive
                    ? "bg-amber-200 text-amber-950 border-accent shadow-xs font-bold"
                    : "text-amber-400/90 border-transparent hover:bg-amber-400/12 hover:text-amber-300",
                ].join(" ")}
              >
                <NavIcon itemKey={item.key} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="mt-6 pt-5 border-t border-slate-800/80">
          <Link
            to="/"
            onClick={onClose}
            className="flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium text-slate-300 hover:bg-slate-800/80 hover:text-white transition-colors"
          >
            <svg className="w-4.5 h-4.5 shrink-0" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M3 10l7-6 7 6" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M5 8.5V17h10V8.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span>Overview Home</span>
          </Link>
        </div>
      </div>

      {/* User & Logout Footer */}
      <div className="p-3.5 border-t border-slate-800/90 bg-primary-dark/40 shrink-0">
        <div className="flex items-center gap-3 px-2 py-2 mb-2">
          <div className="w-8 h-8 rounded-full bg-accent/20 border border-accent/40 text-amber-300 flex items-center justify-center text-xs font-extrabold shrink-0">
            {initial}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold text-white truncate">{userDisplay}</p>
            {user?.email && user?.name && (
              <p className="text-[11px] text-slate-400 truncate">{user.email}</p>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={logout}
          className="w-full py-2 px-3 rounded-lg border border-slate-700 text-xs font-semibold text-slate-300 hover:bg-danger hover:text-white hover:border-danger transition-all duration-150 flex items-center justify-center gap-2 cursor-pointer"
        >
          <svg className="w-3.5 h-3.5" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M7 17H4a1 1 0 01-1-1V4a1 1 0 011-1h3M13 14l4-4-4-4M17 10H7" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Logout
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen z-30">
        {sidebarContent}
      </aside>

      {/* Mobile / Tablet slide-over drawer */}
      {isOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={onClose}
            aria-hidden="true"
          />
          <aside className="relative w-72 max-w-[82vw] h-full z-10 shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}
