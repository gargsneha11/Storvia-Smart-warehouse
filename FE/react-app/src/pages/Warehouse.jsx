import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { getProducts, getSlots, updateSlot, updateProduct } from "../services/api";
import Navbar from "../components/Navbar";

const EPSILON = 1e-8;

function getProductDims(p) { return [Number(p.length), Number(p.breadth), Number(p.height)]; }
function getSlotDims(s) { return [Number(s.length), Number(s.breadth), Number(s.height)]; }
function fitsInSlot(p, s) {
  const pd = getProductDims(p).sort((a, b) => a - b);
  const sd = getSlotDims(s).sort((a, b) => a - b);
  if (pd.some(v => !Number.isFinite(v) || v <= 0) || sd.some(v => !Number.isFinite(v) || v <= 0)) return false;
  return pd.every((d, i) => d <= sd[i] + EPSILON);
}
function unitVolume(p) {
  const [l, b, h] = getProductDims(p);
  if (Number.isFinite(l) && Number.isFinite(b) && Number.isFinite(h) && l > 0 && b > 0 && h > 0) return l * b * h;
  const v = Number(p.volume);
  return Number.isFinite(v) && v > 0 ? v : 0;
}
function availVol(s) { return Math.max(0, Number(s.volume || 0) - Number(s.usedVolume || 0)); }
function slotProductId(s) { return s.productId == null || s.productId === "" ? null : String(s.productId); }
function canAccept(p, s) {
  const existing = slotProductId(s);
  if (existing !== null && existing !== String(p.id)) return false;
  if (!fitsInSlot(p, s)) return false;
  const uv = unitVolume(p), sv = Number(s.volume), used = Number(s.usedVolume || 0);
  return uv > 0 && Number.isFinite(sv) && Number.isFinite(used) && sv - used >= uv - EPSILON;
}
function fmtNum(v) { return Number(v || 0).toLocaleString(); }

export default function Warehouse() {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem("currentuser") || "null");
  const [slots, setSlots] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [allocating, setAllocating] = useState(false);
  const [allocMsg, setAllocMsg] = useState("");
  const [allocResult, setAllocResult] = useState("");
  const [allocError, setAllocError] = useState(false);
  const [modal, setModal] = useState(null);

  useEffect(() => { if (!user) { navigate("/login"); return; } load(); }, []);

  async function load() {
    setLoading(true);
    try {
      const [pr, sr] = await Promise.all([getProducts(user.email), getSlots(user.email)]);
      setProducts(Array.isArray(pr.data?.data) ? pr.data.data : []);
      setSlots(Array.isArray(sr.data?.data) ? sr.data.data : []);
    } catch { setAllocMsg("Could not load warehouse data."); setAllocError(true); }
    finally { setLoading(false); }
  }

  async function allocate() {
    setAllocating(true); setAllocResult(""); setAllocMsg("Checking products and available slots..."); setAllocError(false);
    try {
      const [pr, sr] = await Promise.all([getProducts(user.email), getSlots(user.email)]);
      const freshSlots = (Array.isArray(pr.data?.data) ? sr.data.data : []).map(s => ({ ...s }));
      const freshProducts = (Array.isArray(pr.data?.data) ? pr.data.data : []).map(p => ({ ...p }));

      // Re-fetch correctly
      const freshS = Array.isArray(sr.data?.data) ? sr.data.data.map(s => ({ ...s })) : [];
      const freshP = Array.isArray(pr.data?.data) ? pr.data.data.map(p => ({ ...p })) : [];

      const changedSlots = new Set();
      const changedProducts = new Set();

      const pending = [...freshP]
        .filter(p => Number(p.allocatedQuantity || 0) < Number(p.quantity))
        .sort((a, b) => {
          const diff = unitVolume(b) - unitVolume(a);
          return Math.abs(diff) > EPSILON ? diff : String(a.id).localeCompare(String(b.id));
        });

      const orderedSlots = [...freshS].sort((a, b) => {
        const diff = Number(a.volume) - Number(b.volume);
        return Math.abs(diff) > EPSILON ? diff : String(a.id).localeCompare(String(b.id));
      });

      let newUnits = 0;

      for (const p of pending) {
        const total = Number(p.quantity);
        const uv = unitVolume(p);
        let remaining = total - Number(p.allocatedQuantity || 0);

        if (uv <= 0) {
          p.allocationStatus = Number(p.allocatedQuantity || 0) > 0 ? "Partially Allocated" : "Pending";
          p.allocationMessage = "Cannot allocate: valid unit dimensions or volume are required.";
          changedProducts.add(p); continue;
        }

        for (const s of orderedSlots) {
          if (remaining <= 0) break;
          if (!canAccept(p, s)) continue;
          const av = availVol(s);
          const qty = Math.min(remaining, Math.floor((av + EPSILON) / uv));
          if (qty <= 0) continue;
          const vol = qty * uv;
          s.productId = String(p.id); s.productName = p.name;
          s.productQuantity = Number(s.productQuantity || 0) + qty;
          s.usedVolume = Number(s.usedVolume || 0) + vol;
          if (s.usedVolume > Number(s.volume) && s.usedVolume <= Number(s.volume) + EPSILON) s.usedVolume = Number(s.volume);
          p.allocatedQuantity = Number(p.allocatedQuantity || 0) + qty;
          p.allocatedVolume = Number(p.allocatedVolume || 0) + vol;
          remaining -= qty; newUnits += qty;
          changedSlots.add(s); changedProducts.add(p);
        }

        if (Number(p.allocatedQuantity || 0) >= total) {
          p.allocatedQuantity = total; p.allocationStatus = "Allocated"; p.allocationMessage = "All requested units have been allocated.";
        } else if (Number(p.allocatedQuantity || 0) > 0) {
          p.allocationStatus = "Partially Allocated"; p.allocationMessage = `${p.allocatedQuantity} of ${total} units allocated; ${total - p.allocatedQuantity} remain unallocated.`;
        } else {
          p.allocationStatus = "Pending"; p.allocationMessage = "No suitable available slot found.";
        }
        changedProducts.add(p);
      }

      setAllocMsg("Saving allocation changes...");
      for (const s of changedSlots) {
        await updateSlot(s.id, { userEmail: user.email, usedVolume: Number(s.usedVolume || 0), productId: s.productId || null, productName: s.productName || null, productQuantity: Number(s.productQuantity || 0) });
      }
      for (const p of changedProducts) {
        await updateProduct(p.id, { userEmail: user.email, allocatedQuantity: Number(p.allocatedQuantity || 0), allocatedVolume: Number(p.allocatedVolume || 0), allocationStatus: p.allocationStatus, allocationMessage: p.allocationMessage });
      }

      await load();

      const fullyAlloc = freshP.filter(p => Number(p.quantity) > 0 && Number(p.allocatedQuantity || 0) >= Number(p.quantity)).length;
      const partial = freshP.filter(p => Number(p.allocatedQuantity || 0) > 0 && Number(p.allocatedQuantity || 0) < Number(p.quantity)).length;
      const pend = freshP.filter(p => Number(p.allocatedQuantity || 0) === 0 && Number(p.quantity) > 0).length;
      setAllocResult(`Newly allocated units: ${newUnits}. Fully allocated: ${fullyAlloc}. Partially allocated: ${partial}. Pending: ${pend}.`);
      setAllocMsg("Allocation completed and saved.");
      setAllocError(false);
    } catch (err) {
      setAllocMsg(`Allocation failed: ${err.message}`);
      setAllocError(true);
      await load();
    } finally { setAllocating(false); }
  }

  const sizes = ["Large", "Medium", "Small"];

  return (
    <>
      <Navbar active="warehouse" />

      <div className="dashboard-container">
        <div className="dashboard-intro">
          <span className="page-label">WAREHOUSE</span>
          <h2>Warehouse Slot View</h2>
          <p>View all warehouse slots and allocate products using the Best Fit Decreasing algorithm.</p>
        </div>

        {/* Allocation Action Card */}
        <div className="warehouse-actions">
          <div className="allocation-info">
            <div className="allocation-icon">🤖</div>
            <div className="allocation-text">
              <span className="allocation-tag">AUTO ALLOCATION</span>
              <h2>Allocate Pending Products</h2>
              <p>Automatically assign unallocated products to the best-fit available slots.</p>
            </div>
          </div>
          <button className="allocate-btn" onClick={allocate} disabled={allocating || loading}>
            {allocating ? "Allocating..." : "🚀 Allocate Products"} <span className="arrow">→</span>
          </button>
        </div>

        {allocMsg && (
          <div className={`allocation-result ${allocError ? "allocation-warning" : "allocation-success"}`} style={{ marginBottom: 20 }}>
            <strong>{allocMsg}</strong>
            {allocResult && <p style={{ marginTop: 8, fontSize: 13 }}>{allocResult}</p>}
          </div>
        )}

        {loading ? <p style={{ color: "var(--text-secondary)" }}>Loading warehouse data...</p> : (
          sizes.map(size => {
            const sizeSlots = slots.filter(s => s.size === size);
            return (
              <div key={size} style={{ marginBottom: 32 }}>
                <div className="section-heading" style={{ marginBottom: 12 }}>
                  <span className="section-label">{size.toUpperCase()} SLOTS</span>
                  <h2>{size} Slots <span style={{ fontSize: 14, fontWeight: 500, color: "var(--text-muted)" }}>({sizeSlots.length})</span></h2>
                </div>
                {sizeSlots.length === 0
                  ? <p className="empty-message">No {size.toLowerCase()} slots available. <Link to="/add-slots" style={{ color: "var(--accent-text)" }}>Add slots →</Link></p>
                  : (
                    <div className="warehouse-grid">
                      {sizeSlots.map(s => {
                        const cap = Number(s.volume || 0), used = Number(s.usedVolume || 0);
                        const pct = cap > 0 ? Math.min(100, (used / cap) * 100) : 0;
                        let status = "Available";
                        if (used > 0 && used < cap) status = "Partially Filled";
                        if (cap > 0 && used >= cap - EPSILON) status = "Full";
                        return (
                          <div className="warehouse-slot" key={s.id} onClick={() => setModal(s)}>
                            <div className="slot-id">{s.id}</div>
                            <div className="slot-size">{s.size} Slot</div>
                            <div className="slot-status">{status}</div>
                            <div className="slot-dimensions">{fmtNum(s.length)} × {fmtNum(s.breadth)} × {fmtNum(s.height)} cm</div>
                            <div className={`slot-product${s.productName ? "" : " empty"}`}>{s.productName || "Empty"}</div>
                            {s.productQuantity > 0 && <div className="slot-quantity">{s.productQuantity} units</div>}
                            <div className="slot-capacity">{fmtNum(used)} / {fmtNum(cap)} cm³</div>
                            <div className="slot-progress"><div className="slot-progress-bar" style={{ width: `${pct}%` }} /></div>
                          </div>
                        );
                      })}
                    </div>
                  )
                }
              </div>
            );
          })
        )}
      </div>

      {/* Modal */}
      {modal && (() => {
        const s = modal;
        const cap = Number(s.volume || 0), used = Number(s.usedVolume || 0);
        const pct = cap > 0 ? Math.min(100, (used / cap) * 100) : 0;
        let status = "Available";
        if (used > 0 && used < cap) status = "Partially Filled";
        if (cap > 0 && used >= cap - EPSILON) status = "Full";
        return (
          <div className="modal show" onClick={e => { if (e.target === e.currentTarget) setModal(null); }}>
            <div className="modal-content">
              <button className="close-button" onClick={() => setModal(null)}>×</button>
              <div className="modal-header"><h2>Slot {s.id}</h2></div>
              <div className="slot-detail">
                {[["Slot ID", s.id], ["Size", s.size], ["Status", status], ["Product", s.productName || "None"], ["Quantity", s.productQuantity || 0], ["Capacity", `${fmtNum(s.volume)} cm³`], ["Used", `${fmtNum(s.usedVolume || 0)} cm³`], ["Available", `${fmtNum(Math.max(cap - used, 0))} cm³`]].map(([label, val]) => (
                  <div className="detail-row" key={label}>
                    <span>{label}</span>
                    <strong className={label === "Status" ? "modal-status" : ""}>{val}</strong>
                  </div>
                ))}
              </div>
              <div className="modal-progress">
                <div className="progress-header"><span>Space Used</span><strong>{pct.toFixed(1)}%</strong></div>
                <div className="progress-container"><div className="progress-bar" style={{ width: `${pct}%` }} /></div>
              </div>
            </div>
          </div>
        );
      })()}
    </>
  );
}
