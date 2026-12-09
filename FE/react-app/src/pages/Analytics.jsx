import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Chart, registerables } from "chart.js";
import { getProducts, getSlots } from "../services/api";
import Navbar from "../components/Navbar";

Chart.register(...registerables);

function getNumber(v) {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}
function getQuantity(p) { return Math.max(0, getNumber(p.quantity)); }
function getAllocatedQty(p) { return Math.min(getQuantity(p), Math.max(0, getNumber(p.allocatedQuantity))); }
function getRemainingQty(p) { return Math.max(getQuantity(p) - getAllocatedQty(p), 0); }
function getCapacity(s) { return Math.max(0, getNumber(s.volume)); }
function getUsed(s) { return Math.min(getCapacity(s), Math.max(0, getNumber(s.usedVolume))); }
function getState(s) { return (getUsed(s) > 0 || s.productId || s.productName || getNumber(s.productQuantity) > 0) ? "Occupied" : "Empty"; }
function fmtVol(v) { return `${getNumber(v).toLocaleString(undefined, { maximumFractionDigits: 2 })} cm³`; }

function getAllocationTotals(products) {
  let allocated = 0, pending = 0, notAllocated = 0;
  products.forEach(p => {
    const qty = getQuantity(p), assigned = getAllocatedQty(p), rem = Math.max(qty - assigned, 0);
    allocated += assigned;
    if (assigned === 0) notAllocated += rem;
    else if (rem > 0) pending += rem;
  });
  return { allocated, pending, notAllocated };
}

function slotAnalysis(slots, size) {
  const ss = slots.filter(s => (s.size || "").toLowerCase() === size.toLowerCase());
  const total = ss.length;
  const occupied = ss.filter(s => getState(s) === "Occupied").length;
  const cap = ss.reduce((a, s) => a + getCapacity(s), 0);
  const used = ss.reduce((a, s) => a + getUsed(s), 0);
  const util = cap > 0 ? Math.min(100, (used / cap) * 100) : 0;
  return { total, occupied, empty: total - occupied, utilization: util };
}

function csvValue(v) {
  if (v === null || v === undefined) return '""';
  return `"${String(v).replace(/"/g, '""')}"`;
}
function createCSV(headers, rows) {
  return [headers.map(csvValue).join(","), ...rows.map(r => r.map(csvValue).join(","))].join("\r\n");
}
function downloadCSV(content, filename) {
  const blob = new Blob(["\uFEFF", content], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function datestamp() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
}

export default function Analytics() {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem("currentuser") || "null");
  const [products, setProducts] = useState([]);
  const [slots, setSlots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const categoryRef = useRef(null);
  const allocationRef = useRef(null);
  const utilizationRef = useRef(null);
  const categoryChart = useRef(null);
  const allocationChart = useRef(null);
  const utilizationChart = useRef(null);

  useEffect(() => {
    if (!user) { navigate("/login"); return; }
    load();
  }, []);

  async function load() {
    setLoading(true); setError("");
    try {
      const [pr, sr] = await Promise.all([
        getProducts(user.email),
        getSlots(user.email)
      ]);
      const p = Array.isArray(pr.data?.data) ? pr.data.data : [];
      const s = Array.isArray(sr.data?.data) ? sr.data.data : [];
      setProducts(p); setSlots(s);
    } catch (e) {
      setError(e.response?.data?.message || "Could not load analytics data.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (loading) return;
    renderCharts();
    return () => {
      categoryChart.current?.destroy();
      allocationChart.current?.destroy();
      utilizationChart.current?.destroy();
    };
  }, [products, slots, loading]);

  function renderCharts() {
    categoryChart.current?.destroy();
    allocationChart.current?.destroy();
    utilizationChart.current?.destroy();

    if (categoryRef.current) {
      const cats = {};
      products.forEach(p => { const c = p.category || "Other"; cats[c] = (cats[c] || 0) + getQuantity(p); });
      const labels = Object.keys(cats).length ? Object.keys(cats) : ["No Data"];
      const values = Object.values(cats).length ? Object.values(cats) : [0];
      const ctx = categoryRef.current.getContext("2d");
      const grad = ctx.createLinearGradient(0, 0, 0, 300);
      grad.addColorStop(0, "#fbbf24"); grad.addColorStop(1, "#f59e0b");
      categoryChart.current = new Chart(categoryRef.current, {
        type: "bar",
        data: { labels, datasets: [{ label: "Quantity", data: values, backgroundColor: grad, borderColor: "#d97706", borderWidth: 1, borderRadius: 8, borderSkipped: false, barPercentage: 0.62, categoryPercentage: 0.72 }] },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { x: { grid: { display: false }, border: { display: false }, ticks: { color: "#64748b", font: { size: 12, weight: "600" } } }, y: { beginAtZero: true, border: { display: false }, grid: { color: "#e5e7eb" }, ticks: { color: "#64748b", padding: 10, precision: 0 } } } }
      });
    }

    if (allocationRef.current) {
      const t = getAllocationTotals(products);
      allocationChart.current = new Chart(allocationRef.current, {
        type: "doughnut",
        data: { labels: ["Allocated Units", "Pending Units", "Not Allocated Units"], datasets: [{ data: [t.allocated, t.pending, t.notAllocated], backgroundColor: ["#16a34a", "#f59e0b", "#ef4444"], borderColor: "#ffffff", borderWidth: 4, hoverOffset: 8, spacing: 3 }] },
        options: { responsive: true, maintainAspectRatio: false, cutout: "68%", plugins: { legend: { position: "bottom", labels: { usePointStyle: true, pointStyle: "circle", padding: 18, color: "#475569", font: { size: 12, weight: "600" } } } } }
      });
    }

    if (utilizationRef.current) {
      const sizes = ["Large", "Medium", "Small", "Custom"];
      const vals = sizes.map(sz => {
        const ss = slots.filter(s => (s.size || "").toLowerCase() === sz.toLowerCase());
        const cap = ss.reduce((a, s) => a + getCapacity(s), 0);
        const used = ss.reduce((a, s) => a + getUsed(s), 0);
        return cap > 0 ? Number(Math.min(100, (used / cap) * 100).toFixed(1)) : 0;
      });
      utilizationChart.current = new Chart(utilizationRef.current, {
        type: "bar",
        data: { labels: sizes, datasets: [{ label: "Utilization", data: vals, backgroundColor: ["#f59e0b", "#fbbf24", "#fcd34d", "#fde68a"], borderColor: ["#d97706", "#d97706", "#d97706", "#d97706"], borderWidth: 1, borderRadius: 10, borderSkipped: false, barPercentage: 0.55, categoryPercentage: 0.72 }] },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: { callbacks: { label: ctx => ` Utilization: ${ctx.parsed.y}%` } } }, scales: { x: { grid: { display: false }, border: { display: false }, ticks: { color: "#475569", font: { size: 12, weight: "700" } } }, y: { beginAtZero: true, max: 100, border: { display: false }, grid: { color: "#e5e7eb" }, ticks: { stepSize: 20, color: "#64748b", padding: 10, callback: v => `${v}%` } } } }
      });
    }
  }

  function handleExportProducts() {
    if (!products.length) return alert("No products to export.");
    const headers = ["Product Name", "Category", "Quantity", "Weight (kg)", "Size", "Allocated Quantity", "Remaining Quantity", "Allocation Status"];
    const rows = products.map(p => {
      const qty = getQuantity(p), alloc = getAllocatedQty(p), rem = getRemainingQty(p);
      const status = alloc === 0 ? "Not Allocated" : rem === 0 ? "Fully Allocated" : "Partially Allocated";
      return [p.name || "", p.category || "Other", qty, getNumber(p.weight), p.size || "", alloc, rem, status];
    });
    downloadCSV(createCSV(headers, rows), `storvia-products-${datestamp()}.csv`);
  }

  function handleExportSlots() {
    if (!slots.length) return alert("No slots to export.");
    const headers = ["Slot ID", "Slot Type", "Length (cm)", "Breadth (cm)", "Height (cm)", "Capacity (cm³)", "Used Space (cm³)", "Available Space (cm³)", "Utilization (%)", "Slot State", "Product ID", "Product Name", "Product Quantity"];
    const rows = slots.map(s => {
      const cap = getCapacity(s), used = getUsed(s);
      return [s.id || "", s.size || "", getNumber(s.length), getNumber(s.breadth), getNumber(s.height), cap, used, Math.max(cap - used, 0), ((cap > 0 ? Math.min(100, (used / cap) * 100) : 0)).toFixed(1), getState(s), s.productId || "", s.productName || "", getNumber(s.productQuantity)];
    });
    downloadCSV(createCSV(headers, rows), `storvia-warehouse-slots-${datestamp()}.csv`);
  }

  const totals = getAllocationTotals(products);
  const totalVol = slots.reduce((a, s) => a + getCapacity(s), 0);
  const usedVol = slots.reduce((a, s) => a + getUsed(s), 0);
  const sizes = ["Large", "Medium", "Small", "Custom"];
  const pendingProducts = products.filter(p => getRemainingQty(p) > 0);

  const insights = [];
  if (products.length === 0 && slots.length === 0) {
    insights.push({ title: "No insights available", text: "Add products and warehouse slots to generate insights." });
  } else {
    const util = totalVol > 0 ? (usedVol / totalVol) * 100 : 0;
    if (totalVol === 0) insights.push({ title: "No slot capacity available", text: "Add warehouse slots to calculate space utilization." });
    else if (util >= 80) insights.push({ title: "Warehouse is highly utilized", text: "Your warehouse is using at least 80% of its total volume." });
    else if (util >= 50) insights.push({ title: "Warehouse utilization is moderate", text: "Your warehouse is using between 50% and 80% of its total volume." });
    else insights.push({ title: "Warehouse has available space", text: "A significant amount of warehouse volume is still available." });
    const pendingQty = products.reduce((a, p) => a + getRemainingQty(p), 0);
    if (pendingQty > 0) insights.push({ title: "Pending allocation detected", text: `${pendingQty} product unit(s) still require warehouse space.` });
    else if (products.length > 0) insights.push({ title: "All products allocated", text: "All current product quantities are marked as allocated." });
    const emptySlots = slots.filter(s => getState(s) === "Empty").length;
    if (emptySlots > 0) insights.push({ title: "Empty slots available", text: `${emptySlots} warehouse slot(s) are currently empty.` });
  }

  return (
    <>
      <Navbar active="analytics" />

      <div className="dashboard-container">
        <div className="dashboard-intro">
          <span className="page-label">ANALYTICS</span>
          <h2>Warehouse Analytics</h2>
          <p>Insights and statistics about your warehouse inventory and slot utilization.</p>
        </div>

        {error && <p style={{ color: "var(--status-danger)", marginBottom: 16 }}>{error}</p>}

        {/* CSV Export */}
        <div className="csv-export-card">
          <div className="csv-export-content">
            <div className="csv-export-icon">📊</div>
            <div className="csv-export-text">
              <h3>Export Data</h3>
              <p>Download your products or warehouse slots as a CSV file.</p>
            </div>
          </div>
          <div className="csv-export-buttons">
            <button className="csv-btn csv-btn-primary" onClick={handleExportProducts} disabled={loading}>⬇ Export Products</button>
            <button className="csv-btn csv-btn-secondary" onClick={handleExportSlots} disabled={loading}>⬇ Export Slots</button>
          </div>
        </div>

        {loading ? <p style={{ color: "var(--text-secondary)" }}>Loading analytics data...</p> : (
          <>
            {/* Analysis Grid */}
            <div className="analytics-section">
              <div className="section-header">
                <span className="section-label">PRODUCT ANALYSIS</span>
                <h2>Allocation & Characteristics</h2>
              </div>
              <div className="analysis-grid">
                <div className="analysis-card">
                  <h3>Allocation Summary</h3>
                  <div className="allocation-summary">
                    <div className="analysis-stat"><span>Allocated Units</span><strong className="stat-green">{totals.allocated}</strong></div>
                    <div className="analysis-stat"><span>Partially Pending Units</span><strong className="stat-amber">{totals.pending}</strong></div>
                    <div className="analysis-stat"><span>Not Allocated Units</span><strong className="stat-red">{totals.notAllocated}</strong></div>
                  </div>
                </div>
                <div className="analysis-card">
                  <h3>Product Characteristics</h3>
                  <div className="allocation-summary">
                    <div className="analysis-stat"><span>Fragile Units</span><strong>{products.reduce((a, p) => a + (String(p.fragile || "").toLowerCase() === "yes" ? getQuantity(p) : 0), 0)}</strong></div>
                    <div className="analysis-stat"><span>Non-Fragile Units</span><strong>{products.reduce((a, p) => a + (String(p.fragile || "").toLowerCase() !== "yes" ? getQuantity(p) : 0), 0)}</strong></div>
                    <div className="analysis-stat"><span>Total Inventory Weight</span><strong>{products.reduce((a, p) => a + getQuantity(p) * Math.max(0, getNumber(p.weight)), 0).toFixed(2)} kg</strong></div>
                  </div>
                </div>
              </div>
            </div>

            {/* Charts */}
            <div className="analytics-section charts-section">
              <div className="section-header">
                <span className="section-label">CHARTS</span>
                <h2>Visual Analytics</h2>
              </div>
              <div className="charts-grid">
                <div className="chart-card chart-category">
                  <div className="chart-card-header"><h3>Products by Category</h3><p>Total quantity per category</p></div>
                  <div className="chart-wrapper"><canvas ref={categoryRef} /></div>
                </div>
                <div className="chart-card chart-doughnut">
                  <div className="chart-card-header"><h3>Allocation Status</h3><p>Distribution of allocated vs pending units</p></div>
                  <div className="chart-wrapper"><canvas ref={allocationRef} /></div>
                </div>
                <div className="chart-card chart-card-wide">
                  <div className="chart-card-header"><h3>Slot Utilization by Type</h3><p>Percentage of capacity used per slot size</p></div>
                  <div className="chart-wrapper"><canvas ref={utilizationRef} /></div>
                </div>
              </div>
            </div>

            {/* Slot Analysis */}
            <div className="analytics-section">
              <div className="section-header">
                <span className="section-label">SLOT ANALYSIS</span>
                <h2>Warehouse Slot Breakdown</h2>
              </div>
              <div className="slot-analysis-grid">
                {sizes.map(sz => {
                  const a = slotAnalysis(slots, sz);
                  const prefix = sz.toLowerCase();
                  return (
                    <div className="slot-analysis-card" key={sz}>
                      <span className={`slot-type-badge badge-${prefix}`}>{sz}</span>
                      <h3>{sz} Slots</h3>
                      <div className="slot-analysis-row"><span>Total</span><strong>{a.total}</strong></div>
                      <div className="slot-analysis-row"><span>Occupied</span><strong>{a.occupied}</strong></div>
                      <div className="slot-analysis-row"><span>Empty</span><strong>{a.empty}</strong></div>
                      <div className="slot-utilization">
                        <div className="slot-utilization-header"><span>Utilization</span><strong>{a.utilization.toFixed(1)}%</strong></div>
                        <div className="progress-container"><div className="progress-bar" style={{ width: `${a.utilization}%` }} /></div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Space Summary */}
            <div className="analytics-section">
              <div className="section-header">
                <span className="section-label">SPACE SUMMARY</span>
                <h2>Total Warehouse Space</h2>
              </div>
              <div className="space-summary">
                <div className="space-card"><span>Used Space</span><strong>{fmtVol(usedVol)}</strong></div>
                <div className="space-card"><span>Available Space</span><strong>{fmtVol(Math.max(totalVol - usedVol, 0))}</strong></div>
                <div className="space-card">
                  <span>Most Utilized Slot Type</span>
                  <strong>
                    {(() => {
                      let best = "-", high = -1;
                      sizes.forEach(sz => {
                        const ss = slots.filter(s => (s.size || "").toLowerCase() === sz.toLowerCase());
                        const cap = ss.reduce((a, s) => a + getCapacity(s), 0);
                        const used = ss.reduce((a, s) => a + getUsed(s), 0);
                        if (cap > 0) { const u = (used / cap) * 100; if (u > high) { high = u; best = sz; } }
                      });
                      return best;
                    })()}
                  </strong>
                </div>
              </div>
            </div>

            {/* Pending Products */}
            <div className="analytics-section">
              <div className="section-header">
                <span className="section-label">PENDING</span>
                <h2>Products Awaiting Allocation</h2>
              </div>
              <div className="pending-product-list">
                {pendingProducts.length === 0
                  ? <p className="empty-message">No pending products.</p>
                  : pendingProducts.map(p => (
                    <div className="pending-product" key={p.id}>
                      <div>
                        <div className="pending-product-name">{p.name || "Unnamed product"}</div>
                        <div className="pending-product-details">Category: {p.category || "Other"}</div>
                      </div>
                      <div className="pending-product-status">{getRemainingQty(p)} remaining</div>
                    </div>
                  ))
                }
              </div>
            </div>

            {/* Insights */}
            <div className="analytics-section">
              <div className="section-header">
                <span className="section-label">INSIGHTS</span>
                <h2>Warehouse Insights</h2>
              </div>
              <div className="insights-container">
                {insights.map((ins, i) => (
                  <div className="insight-card" key={i}>
                    <strong>{ins.title}</strong>
                    <p>{ins.text}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="analytics-actions">
              <button className="refresh-btn" onClick={load}>🔄 Refresh Analytics Data</button>
            </div>
          </>
        )}
      </div>
    </>
  );
}
