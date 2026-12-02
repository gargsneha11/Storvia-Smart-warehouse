import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { createSlots } from "../services/api";
import Navbar from "../components/Navbar";
import AlertBanner from "../components/AlertBanner";

const EMPTY = { slotType: "", length: "", breadth: "", height: "", numberOfSlots: "" };

export default function AddSlots() {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem("currentuser") || "null");
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [alert, setAlert] = useState({ msg: "", type: "" });

  useEffect(() => { if (!user) navigate("/login"); }, []);

  function showAlert(msg, type) { setAlert({ msg, type }); setTimeout(() => setAlert({ msg: "", type: "" }), 5000); }

  function handleChange(e) { setForm(prev => ({ ...prev, [e.target.name]: e.target.value })); }

  async function handleSubmit(e) {
    e.preventDefault();
    const { slotType, length, breadth, height, numberOfSlots } = form;
    if (!["Small", "Medium", "Large"].includes(slotType)) { showAlert("Please select a valid slot type.", "warning"); return; }
    const l = Number(length), b = Number(breadth), h = Number(height), n = Number(numberOfSlots);
    if (!Number.isFinite(l) || l <= 0 || !Number.isFinite(b) || b <= 0 || !Number.isFinite(h) || h <= 0) { showAlert("Length, breadth, and height must be greater than 0.", "warning"); return; }
    if (!Number.isInteger(n) || n < 1) { showAlert("Number of slots must be a positive whole number.", "warning"); return; }
    setSaving(true);
    try {
      const res = await createSlots({ slotType, length: l, breadth: b, height: h, numberOfSlots: n, userEmail: user.email });
      const count = res.data?.count || n;
      showAlert(`${count} ${slotType} slot(s) added successfully (${l} × ${b} × ${h} cm).`, "success");
      setForm(EMPTY);
    } catch (err) {
      showAlert(err.response?.data?.message || "Could not connect to the backend.", "error");
    } finally { setSaving(false); }
  }

  return (
    <>
      <Navbar active="add-slots" />

      <div className="dashboard-container">
        <div className="dashboard-intro">
          <span className="page-label">WAREHOUSE</span>
          <h2>Add Warehouse Slots</h2>
          <p>Create new storage slots for your warehouse. Define the slot type, dimensions, and how many to add.</p>
        </div>

        <AlertBanner msg={alert.msg} type={alert.type} />

        <div className="analysis-card" style={{ maxWidth: 560 }}>
          <div className="section-heading">
            <h2>🏭 New Slot Configuration</h2>
            <p>Slots are grouped by type: Large (A-xx), Medium (B-xx), Small (C-xx).</p>
          </div>
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Slot Type *</label>
              <select name="slotType" value={form.slotType} onChange={handleChange} style={{ width: "100%", height: 46, padding: "0 14px", border: "1px solid #d0d5dd", borderRadius: 8, fontSize: 14, background: "#fff" }} required>
                <option value="">Select slot type</option>
                <option value="Large">Large</option>
                <option value="Medium">Medium</option>
                <option value="Small">Small</option>
              </select>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
              <div className="form-group">
                <label>Length (cm) *</label>
                <input name="length" type="number" min="0.1" step="any" value={form.length} onChange={handleChange} placeholder="cm" required />
              </div>
              <div className="form-group">
                <label>Breadth (cm) *</label>
                <input name="breadth" type="number" min="0.1" step="any" value={form.breadth} onChange={handleChange} placeholder="cm" required />
              </div>
              <div className="form-group">
                <label>Height (cm) *</label>
                <input name="height" type="number" min="0.1" step="any" value={form.height} onChange={handleChange} placeholder="cm" required />
              </div>
            </div>
            {form.length && form.breadth && form.height && (
              <p style={{ fontSize: 13, color: "var(--text-secondary)", marginBottom: 12 }}>
                Volume: <strong>{(Number(form.length) * Number(form.breadth) * Number(form.height)).toLocaleString()} cm³</strong>
              </p>
            )}
            <div className="form-group">
              <label>Number of Slots *</label>
              <input name="numberOfSlots" type="number" min="1" step="1" value={form.numberOfSlots} onChange={handleChange} placeholder="e.g. 5" required />
            </div>
            <button type="submit" disabled={saving}>{saving ? "Saving Slots..." : "Add Slots"}</button>
          </form>
        </div>

        <div className="analysis-card" style={{ marginTop: 24 }}>
          <div className="section-heading">
            <h2>ℹ️ Slot Naming Convention</h2>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 16 }}>
            {[{ type: "Large", prefix: "A", color: "#ede9fe", textColor: "#6d28d9" }, { type: "Medium", prefix: "B", color: "#fef3c7", textColor: "#92400e" }, { type: "Small", prefix: "C", color: "#e0f2fe", textColor: "#0369a1" }].map(s => (
              <div key={s.type} style={{ background: s.color, border: `1px solid ${s.color}`, borderRadius: 10, padding: "16px 20px" }}>
                <div style={{ fontWeight: 800, fontSize: 13, color: s.textColor, marginBottom: 4 }}>{s.type} Slots</div>
                <div style={{ fontSize: 13, color: "var(--text-secondary)" }}>Prefix: <strong style={{ color: s.textColor }}>{s.prefix}-xx</strong></div>
                <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 4 }}>e.g. {s.prefix}-01, {s.prefix}-02...</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
