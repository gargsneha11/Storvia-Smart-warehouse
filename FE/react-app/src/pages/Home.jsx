import { Link } from "react-router-dom";
import heroImg from "../assets/images/hero.png";
import Navbar from "../components/layout/Navbar";
import Badge from "../components/common/Badge";
import Card from "../components/common/Card";
import { useAuth } from "../hooks/useAuth";

const CURRENT_YEAR = new Date().getFullYear();

const FEATURES = [
  {
    icon: "📦",
    title: "Product Management",
    desc: "Add, edit, and track all your products with detailed information including dimensions, weight, and fragility.",
  },
  {
    icon: "🏭",
    title: "Slot Management",
    desc: "Create and manage warehouse slots of different sizes. Organize your storage space efficiently.",
  },
  {
    icon: "🤖",
    title: "Smart Allocation",
    desc: "Automatically allocate products to the best-fit warehouse slots using our Best Fit Decreasing algorithm.",
  },
  {
    icon: "📊",
    title: "Analytics & Insights",
    desc: "Get detailed analytics on warehouse utilization, product allocation status, and space efficiency.",
  },
  {
    icon: "📥",
    title: "CSV Export",
    desc: "Export your products and warehouse slot data to CSV for reporting and external analysis.",
  },
  {
    icon: "🔒",
    title: "Secure & Private",
    desc: "Your data is securely stored and isolated per user account. Only you can see your warehouse data.",
  },
];

export default function Home() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen flex flex-col bg-bg-body text-primary">
      <Navbar variant="landing" />

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-16">
        {/* Hero */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 items-center mb-16">
          <div className="flex flex-col items-start max-w-xl">
            <Badge variant="amber" size="xs" rounded="md" className="mb-3">
              SMART WAREHOUSE MANAGEMENT
            </Badge>
            <h2 className="text-3xl sm:text-[42px] font-extrabold leading-[1.15] tracking-tight text-primary mb-4">
              Manage Your Warehouse <span className="text-accent">Smarter</span> &amp; Faster
            </h2>
            <p className="text-base leading-relaxed text-slate-600 mb-7">
              Storvia helps you track products, manage storage slots, and optimize warehouse space — all in one place.
            </p>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full sm:w-auto">
              <Link
                to={user ? "/dashboard" : "/signup"}
                className="group inline-flex items-center justify-center gap-2 h-11 px-5.5 rounded-lg bg-accent text-amber-950 border border-accent-hover text-sm font-extrabold shadow-sm hover:bg-accent-hover hover:text-white hover:-translate-y-0.5 hover:shadow-md transition-all duration-150 whitespace-nowrap"
              >
                <span>{user ? "Go to Dashboard" : "Get Started"}</span>
                <span className="transition-transform duration-150 group-hover:translate-x-1">→</span>
              </Link>
              <Link
                to={user ? "/warehouse" : "/login"}
                className="inline-flex items-center justify-center h-11 px-5 rounded-lg bg-white text-primary border border-slate-300 text-sm font-bold hover:border-accent hover:text-accent-text hover:bg-accent-subtle hover:-translate-y-0.5 hover:shadow-xs transition-all duration-150 whitespace-nowrap"
              >
                View Warehouse
              </Link>
            </div>
          </div>

          <div className="group w-full h-64 sm:h-90 lg:h-[430px] overflow-hidden rounded-2xl border border-slate-200 shadow-card-hover bg-slate-100">
            <img
              src={heroImg}
              alt="Warehouse management"
              className="w-full h-full object-cover block transition-transform duration-500 group-hover:scale-[1.03]"
            />
          </div>
        </section>

        {/* Features */}
        <section className="mb-14">
          <div className="flex flex-col items-start mb-7">
            <Badge variant="amber" size="xs" rounded="md" className="mb-2.5">
              FEATURES
            </Badge>
            <h2 className="text-2xl sm:text-[26px] font-extrabold text-primary tracking-tight mb-2">
              Everything You Need to Run Your Warehouse
            </h2>
            <p className="text-[15px] leading-relaxed text-slate-600 max-w-2xl">
              From product tracking to smart slot allocation, Storvia covers every aspect of warehouse management.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {FEATURES.map((f) => (
              <Card
                key={f.title}
                hoverable
                padding="md"
                className="flex flex-col items-start"
              >
                <div
                  className="w-11 h-11 rounded-xl bg-accent-subtle border border-amber-300/60 flex items-center justify-center text-xl mb-4 shrink-0"
                  aria-hidden="true"
                >
                  {f.icon}
                </div>
                <h3 className="text-[17px] font-extrabold text-primary tracking-tight mb-2">
                  {f.title}
                </h3>
                <p className="text-[13.5px] leading-relaxed text-slate-600">
                  {f.desc}
                </p>
              </Card>
            ))}
          </div>
        </section>

        {/* CTA */}
        <section className="bg-white border border-slate-200 border-l-4 border-l-accent rounded-2xl p-6 sm:px-9 sm:py-8 shadow-card flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div className="max-w-xl">
            <Badge variant="amber" size="xs" rounded="md" className="mb-2">
              GET STARTED
            </Badge>
            <h2 className="text-xl sm:text-[22px] font-extrabold text-primary tracking-tight mb-1.5">
              Ready to Optimize Your Warehouse?
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Join Storvia today and start managing your warehouse inventory with ease and precision.
            </p>
          </div>
          <Link
            to={user ? "/dashboard" : "/signup"}
            className="group inline-flex items-center justify-center gap-2 h-11 px-5.5 rounded-lg bg-accent text-amber-950 border border-accent-hover text-sm font-extrabold shadow-sm hover:bg-accent-hover hover:text-white hover:-translate-y-0.5 hover:shadow-md transition-all duration-150 whitespace-nowrap shrink-0"
          >
            <span>{user ? "Open Dashboard" : "Create Free Account"}</span>
            <span className="transition-transform duration-150 group-hover:translate-x-1">→</span>
          </Link>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-primary text-white border-t border-white/10 mt-auto">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-9 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr] gap-9">
          <div>
            <h2 className="text-xl font-extrabold tracking-tight text-white">Storvia</h2>
            <p className="text-[13px] leading-relaxed text-slate-400 mt-3 mb-4 max-w-xs">
              A smart warehouse management system built with Node.js, Express, MongoDB, and React.
            </p>
            <span className="inline-flex items-center gap-2 bg-emerald-500/12 border border-emerald-500/30 px-2.5 py-1 rounded-full text-[11px] font-bold text-emerald-400">
              <span className="w-1.5 h-1.5 rounded-full bg-success" />
              API Online
            </span>
          </div>

          <div>
            <h4 className="text-sm font-bold text-white mb-4 tracking-wide">Navigation</h4>
            <ul className="flex flex-col gap-2.5 text-[13px] font-medium text-slate-400">
              <li><Link to="/" className="hover:text-accent transition-colors">Home</Link></li>
              {user && <li><Link to="/dashboard" className="hover:text-accent transition-colors">Dashboard</Link></li>}
              {user && <li><Link to="/products" className="hover:text-accent transition-colors">Products</Link></li>}
              {user && <li><Link to="/warehouse" className="hover:text-accent transition-colors">Warehouse</Link></li>}
              {user && <li><Link to="/analytics" className="hover:text-accent transition-colors">Analytics</Link></li>}
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-bold text-white mb-4 tracking-wide">Account</h4>
            <ul className="flex flex-col gap-2.5 text-[13px] font-medium text-slate-400">
              {!user && <li><Link to="/login" className="hover:text-accent transition-colors">Login</Link></li>}
              {!user && <li><Link to="/signup" className="hover:text-accent transition-colors">Sign Up</Link></li>}
              {user && <li><Link to="/add-slots" className="hover:text-accent transition-colors">Add Slots</Link></li>}
            </ul>
          </div>
        </div>

        <div className="border-t border-white/10 py-4.5">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-wrap items-center justify-between gap-2.5 text-xs text-slate-500">
            <span>© {CURRENT_YEAR} Storvia. All rights reserved.</span>
            <span className="font-mono text-[11.5px] text-slate-400">
              Node.js · Express · MongoDB · React
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
