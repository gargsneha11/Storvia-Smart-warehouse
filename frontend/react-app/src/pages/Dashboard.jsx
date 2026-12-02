import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { getProducts, getSlots } from "../services/api";
import Navbar from "../components/Navbar";
import StatCard from "../components/StatCard";
import InventoryRow from "../components/InventoryRow";
import WarehouseAlerts from "../components/WarehouseAlerts";

export default function Dashboard() {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem("currentuser") || "null");
  const [products, setProducts] = useState([]);
  const [slots, setSlots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) { navigate("/login"); return; }
    load();
  }, []);

  async function load() {
    setLoading(true); setError("");
    try {
      const [pr, sr] = await Promise.all([getProducts(user.email), getSlots(user.email)]);
      setProducts(Array.isArray(pr.data?.data) ? pr.data.data : []);
      setSlots(Array.isArray(sr.data?.data) ? sr.data.data : []);
    } catch {
      setError("Could not load dashboard data. Check that the backend is running.");
    } finally {
      setLoading(false);
    }
  }

  // ── Computed stats ────────────────────────────────────────────────────────
  const totalQuantity    = products.reduce((a, p) => a + Number(p.quantity || 0), 0);
  const totalWeight      = products.reduce((a, p) => a + Number(p.quantity || 0) * Number(p.weight || 0), 0);
  const occupiedSlots    = slots.filter(s => Number(s.usedVolume || 0) > 0).length;
  const availableSlots   = slots.filter(s => Number(s.usedVolume || 0) < Number(s.volume || 0)).length;
  const allocatedProducts = products.filter(p => String(p.allocationStatus || "").toLowerCase() === "allocated");
  const totalCapacity    = slots.reduce((a, s) => a + Number(s.volume || 0), 0);
  const usedCapacity     = slots.reduce((a, s) => a + Number(s.usedVolume || 0), 0);
  const usedPct          = totalCapacity > 0 ? Math.min(100, Math.max(0, (usedCapacity / totalCapacity) * 100)) : 0;
  const freePct          = 100 - usedPct;

  return (
    <>
      <Navbar active="dashboard" />

      <div className="dashboard-container">
        <div className="dashboard-intro">
          <span className="page-label">SYSTEM OVERVIEW</span>
          <h2>Warehouse Dashboard</h2>
          <p>Monitor your products, inventory capacity, and warehouse space in real time.</p>
        </div>

        {error && <p style={{ color: "var(--status-danger)", marginBottom: 16 }}>{error}</p>}

        {loading ? (
          <p style={{ color: "var(--text-secondary)" }}>Loading dashboard data...</p>
        ) : (
          <>
            {/* ── Stats Grid ─────────────────────────────────────────────── */}
            <div className="stats-grid">
              <StatCard label="Total Products"    value={products.length} />
              <StatCard label="Total Quantity"    value={totalQuantity} />
              <StatCard label="Total Weight"      value={`${totalWeight.toFixed(2)} kg`} />
              <StatCard label="Occupied Slots"    value={occupiedSlots} />
              <StatCard label="Available Slots"   value={availableSlots} />
              <StatCard label="Inventory Entries" value={allocatedProducts.length} />
            </div>

            {/* ── Space Analysis ─────────────────────────────────────────── */}
            <div className="analysis-card">
              <div className="section-heading">
                <h2>Warehouse Space Analysis</h2>
                <p>Current warehouse utilization</p>
              </div>
              <div className="space-info">
                <div>
                  <span>Used Space</span>
                  <strong id="usedSpace" style={{ color: "#b45309" }}>{usedPct.toFixed(1)}%</strong>
                </div>
                <div>
                  <span>Available Space</span>
                  <strong id="freeSpace" style={{ color: "#047857" }}>{freePct.toFixed(1)}%</strong>
                </div>
              </div>
              <div className="progress-container">
                <div className="progress-bar" style={{ width: `${usedPct}%` }} />
              </div>
            </div>

            {/* ── Warehouse Alerts ───────────────────────────────────────── */}
            <WarehouseAlerts products={products} slots={slots} />

            {/* ── Inventory Summary ──────────────────────────────────────── */}
            <div className="inventory-card">
              <div className="section-heading">
                <h2>Inventory Summary</h2>
                <p>Products currently stored in the warehouse.</p>
              </div>
              {allocatedProducts.length === 0 ? (
                <p className="empty-message">No allocated inventory available yet.</p>
              ) : (
                allocatedProducts.map(p => (
                  <InventoryRow key={p.id} product={p} slots={slots} />
                ))
              )}
            </div>
          </>
        )}
      </div>
    </>
  );
}
