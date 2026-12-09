import { Link, useNavigate } from "react-router-dom";

export default function Navbar({ active }) {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem("currentuser") || "null");

  function logout() {
    localStorage.removeItem("currentuser");
    navigate("/login");
  }

  return (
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
        <Link to="/dashboard"  className={active === "dashboard"  ? "active" : ""}>Dashboard</Link>
        <Link to="/products"   className={active === "products"   ? "active" : ""}>Products</Link>
        <Link to="/add-slots"  className={active === "add-slots"  ? "active" : ""}>Add Slots</Link>
        <Link to="/warehouse"  className={active === "warehouse"  ? "active" : ""}>Warehouse</Link>
        <Link to="/analytics"  className={active === "analytics"  ? "active" : ""}>Analytics</Link>
      </nav>
      <div className="user-section">
        <span id="welcomeUser">Welcome, {user?.name || user?.email}</span>
        <button onClick={logout}>Logout</button>
      </div>
    </header>
  );
}
