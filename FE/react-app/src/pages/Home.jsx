import { Link, useNavigate } from "react-router-dom";
import heroImg from "../assets/hero.png";

export default function Home() {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem("currentuser") || "null");

  return (
    <>
      <header className="dashboard-header">
        <div className="brand">
          <h1>
            <span className="brand-mark">
              <svg viewBox="0 0 18 18" fill="none" xmlns="http://www.w3.org/2000/svg">
                <rect x="1" y="1" width="7" height="7" rx="1.5" fill="currentColor" />
                <rect x="10" y="1" width="7" height="7" rx="1.5" fill="currentColor" />
                <rect x="1" y="10" width="7" height="7" rx="1.5" fill="currentColor" />
                <rect x="10" y="10" width="7" height="7" rx="1.5" fill="currentColor" />
              </svg>
            </span>
            Storvia
          </h1>
        </div>
        <nav className="dashboard-nav">
          {user && <Link to="/dashboard">Dashboard</Link>}
          {user && <Link to="/products">Products</Link>}
          {user && <Link to="/add-slots">Add Slots</Link>}
          {user && <Link to="/warehouse">Warehouse</Link>}
          {user && <Link to="/analytics">Analytics</Link>}
        </nav>
        <div className="user-section">
          {user && <span id="welcomeUser">Welcome, {user.name || user.email}</span>}
          {user
            ? <button onClick={() => { localStorage.removeItem("currentuser"); navigate("/login"); }}>Logout</button>
            : <button onClick={() => navigate("/login")}>Login</button>
          }
        </div>
      </header>

      <div className="dashboard-container">
        {/* Hero */}
        <section className="home-hero">
          <div className="home-hero-content">
            <span className="page-label">SMART WAREHOUSE MANAGEMENT</span>
            <h2>Manage Your Warehouse <span>Smarter</span> & Faster</h2>
            <p>Storvia helps you track products, manage storage slots, and optimize warehouse space — all in one place.</p>
            <div className="home-actions">
              {user
                ? <Link to="/dashboard" className="home-primary-btn">Go to Dashboard <span>→</span></Link>
                : <Link to="/signup" className="home-primary-btn">Get Started <span>→</span></Link>
              }
              <Link to={user ? "/warehouse" : "/login"} className="home-secondary-btn">View Warehouse</Link>
            </div>
          </div>
          <div className="home-hero-image">
            <img src={heroImg} alt="Warehouse management" />
          </div>
        </section>

        {/* Features */}
        <div className="home-intro">
          <span className="page-label">FEATURES</span>
          <h2>Everything You Need to Run Your Warehouse</h2>
          <p>From product tracking to smart slot allocation, Storvia covers every aspect of warehouse management.</p>
        </div>
        <div className="home-features">
          {[
            { icon: "📦", title: "Product Management", desc: "Add, edit, and track all your products with detailed information including dimensions, weight, and fragility." },
            { icon: "🏭", title: "Slot Management", desc: "Create and manage warehouse slots of different sizes. Organize your storage space efficiently." },
            { icon: "🤖", title: "Smart Allocation", desc: "Automatically allocate products to the best-fit warehouse slots using our Best Fit Decreasing algorithm." },
            { icon: "📊", title: "Analytics & Insights", desc: "Get detailed analytics on warehouse utilization, product allocation status, and space efficiency." },
            { icon: "📥", title: "CSV Export", desc: "Export your products and warehouse slot data to CSV for reporting and external analysis." },
            { icon: "🔒", title: "Secure & Private", desc: "Your data is securely stored and isolated per user account. Only you can see your warehouse data." },
          ].map(f => (
            <div className="home-feature-card analysis-card" key={f.title}>
              <div className="home-feature-icon">{f.icon}</div>
              <div className="section-heading">
                <h2>{f.title}</h2>
                <p>{f.desc}</p>
              </div>
            </div>
          ))}
        </div>

        {/* CTA */}
        <div className="home-cta">
          <div className="home-cta-content">
            <span className="page-label">GET STARTED</span>
            <h2>Ready to Optimize Your Warehouse?</h2>
            <p>Join Storvia today and start managing your warehouse inventory with ease and precision.</p>
          </div>
          {user
            ? <Link to="/dashboard" className="home-primary-btn">Open Dashboard <span>→</span></Link>
            : <Link to="/signup" className="home-primary-btn">Create Free Account <span>→</span></Link>
          }
        </div>
      </div>

      {/* Footer */}
      <footer className="home-footer">
        <div className="footer-inner">
          <div className="footer-brand-col">
            <div className="brand"><h1>Storvia</h1></div>
            <p className="footer-desc">A smart warehouse management system built with Node.js, Express, MongoDB, and React.</p>
            <span className="footer-status-pill"><span className="status-dot" />API Online</span>
          </div>
          <div className="footer-col">
            <h4>Navigation</h4>
            <ul className="footer-links">
              <li><Link to="/">Home</Link></li>
              {user && <li><Link to="/dashboard">Dashboard</Link></li>}
              {user && <li><Link to="/products">Products</Link></li>}
              {user && <li><Link to="/warehouse">Warehouse</Link></li>}
              {user && <li><Link to="/analytics">Analytics</Link></li>}
            </ul>
          </div>
          <div className="footer-col">
            <h4>Account</h4>
            <ul className="footer-links">
              {!user && <li><Link to="/login">Login</Link></li>}
              {!user && <li><Link to="/signup">Sign Up</Link></li>}
              {user && <li><Link to="/add-slots">Add Slots</Link></li>}
            </ul>
          </div>
        </div>
        <div className="footer-bottom">
          <div className="footer-bottom-inner" style={{ maxWidth: 1200, margin: "0 auto", padding: "0 24px" }}>
            <span>© {new Date().getFullYear()} Storvia. All rights reserved.</span>
            <span className="footer-tech">Node.js · Express · MongoDB · React</span>
          </div>
        </div>
      </footer>
    </>
  );
}
