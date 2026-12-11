import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { APP_NAV_ITEMS } from "../../utils/navItems";
import BrandMark from "./BrandMark";
import { useAuth } from "../../hooks/useAuth";

/**
 * Top navigation bar supporting both the authenticated app shell and the landing page.
 */
export default function Navbar({
  active,
  variant = "app",
  onMenuOpen,
}) {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (variant === "landing") {
    return (
      <header className="sticky top-0 z-40 bg-primary border-b-2 border-accent shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5 text-amber-100 shrink-0">
            <BrandMark />
            <span className="text-xl font-extrabold tracking-tight">Storvia</span>
          </Link>

          {user && (
            <nav
              className="hidden md:flex items-center gap-1.5 overflow-x-auto no-scrollbar"
              aria-label="Primary navigation"
            >
              {APP_NAV_ITEMS.map((item) => (
                <Link
                  key={item.key}
                  to={item.to}
                  className={[
                    "px-3.5 py-2 rounded-lg text-sm font-semibold whitespace-nowrap transition-all duration-150 border",
                    active === item.key
                      ? "bg-amber-200 text-amber-950 border-accent font-bold"
                      : "text-amber-400 border-transparent hover:bg-amber-300/15 hover:text-amber-300",
                  ].join(" ")}
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          )}

          <div className="flex items-center gap-2.5 shrink-0">
            {user && (
              <span
                id="welcomeUser"
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold text-white/90 bg-amber-500/15 border border-amber-500/35"
              >
                <span aria-hidden="true">👤</span>
                <span className="max-w-44 truncate">Welcome, {user.name || user.email}</span>
              </span>
            )}

            {user ? (
              <button
                type="button"
                onClick={logout}
                className="px-3.5 py-1.5 rounded-full border border-white/20 text-xs font-semibold text-white/85 hover:bg-danger hover:text-white hover:border-danger transition-all cursor-pointer"
              >
                Logout
              </button>
            ) : (
              <button
                type="button"
                onClick={() => navigate("/login")}
                className="px-4 py-1.5 rounded-full bg-accent text-amber-950 border border-accent-hover text-xs font-bold hover:bg-accent-hover hover:text-white transition-all cursor-pointer"
              >
                Login
              </button>
            )}

            {user && (
              <button
                type="button"
                onClick={() => setMobileMenuOpen((v) => !v)}
                aria-label="Toggle navigation menu"
                aria-expanded={mobileMenuOpen}
                className="md:hidden w-9 h-9 rounded-lg border border-white/15 text-amber-300 hover:bg-white/10 flex items-center justify-center cursor-pointer"
              >
                <svg className="w-5 h-5" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2">
                  {mobileMenuOpen ? (
                    <path d="M5 5l10 10M15 5L5 15" strokeLinecap="round" />
                  ) : (
                    <path d="M3 6h14M3 10h14M3 14h14" strokeLinecap="round" />
                  )}
                </svg>
              </button>
            )}
          </div>
        </div>

        {/* Mobile dropdown links for landing */}
        {user && mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-800 bg-primary-light px-4 py-3 flex flex-col gap-1">
            <p className="px-2 py-1 text-xs text-slate-300 sm:hidden">
              Welcome, {user.name || user.email}
            </p>
            {APP_NAV_ITEMS.map((item) => (
              <Link
                key={item.key}
                to={item.to}
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-lg text-sm font-semibold text-amber-300 hover:bg-amber-400/15"
              >
                {item.label}
              </Link>
            ))}
          </div>
        )}
      </header>
    );
  }

  // App shell top header (paired with Sidebar inside PageLayout)
  return (
    <header className="sticky top-0 z-20 h-16 bg-primary border-b-2 border-accent px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3 shadow-sm">
      <div className="flex items-center gap-3 min-w-0">
        {onMenuOpen && (
          <button
            type="button"
            onClick={onMenuOpen}
            aria-label="Open navigation sidebar"
            className="lg:hidden w-9 h-9 rounded-lg border border-white/15 text-amber-300 hover:bg-white/10 flex items-center justify-center shrink-0 cursor-pointer"
          >
            <svg className="w-5 h-5" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M3 6h14M3 10h14M3 14h14" strokeLinecap="round" />
            </svg>
          </button>
        )}

        <Link to="/" className="flex items-center gap-2 text-amber-100 lg:hidden shrink-0">
          <BrandMark className="w-7 h-7" />
          <span className="text-lg font-extrabold tracking-tight">Storvia</span>
        </Link>

        {/* Compact inline links on tablet/desktop for fast 1-click switching */}
        <nav
          className="hidden md:flex lg:hidden items-center gap-1 overflow-x-auto no-scrollbar"
          aria-label="Quick navigation"
        >
          {APP_NAV_ITEMS.map((item) => (
            <Link
              key={item.key}
              to={item.to}
              className={[
                "px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap transition-colors",
                active === item.key
                  ? "bg-amber-200 text-amber-950 font-bold"
                  : "text-amber-400 hover:bg-amber-300/15",
              ].join(" ")}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="hidden lg:flex items-center gap-2 text-xs font-semibold text-slate-300">
          <span className="w-2 h-2 rounded-full bg-success inline-block" />
          <span>Smart Warehouse Workspace</span>
        </div>
      </div>

      <div className="flex items-center gap-2.5 shrink-0">
        {user && (
          <span
            id="welcomeUser"
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold text-white/90 bg-amber-500/15 border border-amber-500/35"
          >
            <span aria-hidden="true">👤</span>
            <span className="max-w-44 truncate">Welcome, {user.name || user.email}</span>
          </span>
        )}
        <button
          type="button"
          onClick={logout}
          className="px-3.5 py-1.5 rounded-full border border-white/20 text-xs font-semibold text-white/85 hover:bg-danger hover:text-white hover:border-danger transition-all cursor-pointer"
        >
          Logout
        </button>
      </div>
    </header>
  );
}
