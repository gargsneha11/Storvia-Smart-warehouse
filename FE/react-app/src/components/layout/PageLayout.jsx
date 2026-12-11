import { useState } from "react";
import Sidebar from "./Sidebar";
import Navbar from "./Navbar";

/**
 * Shared responsive SaaS shell with persistent desktop sidebar, mobile drawer, and top bar.
 */
export default function PageLayout({ active, children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen flex bg-bg-body text-primary">
      <Sidebar
        active={active}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <Navbar active={active} onMenuOpen={() => setSidebarOpen(true)} />
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-14">
          {children}
        </main>
      </div>
    </div>
  );
}
