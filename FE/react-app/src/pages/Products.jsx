import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { getProducts, createProduct, updateProduct, deleteProduct } from "../services/api";
import Navbar from "../components/Navbar";
import AlertBanner from "../components/AlertBanner";

const CATEGORIES = ["Laptop", "Mobile", "Monitor", "Keyboard", "Mouse", "Headphones", "Printer", "Router", "Cables", "Computer Accessories", "Other"];
const UNITS = ["Pieces", "Boxes", "Sets", "Packs", "Cartons"];
const STANDARD_DIMS = {
  Small:  { length: 30,  breadth: 20, height: 20 },
  Medium: { length: 60,  breadth: 40, height: 40 },
  Large:  { length: 100, breadth: 80, height: 80 },
};
const EMPTY_FORM = { name: "", category: "", quantity: "", unit: "Pieces", itemsPerUnit: "1", size: "", length: "", breadth: "", height: "", weight: "", fragile: "No" };

function statusClass(p) {
  const alloc = Number(p.allocatedQuantity) || 0;
  const qty   = Number(p.quantity) || 0;
  if (alloc <= 0)       return { label: "Pending",              cls: "status-pending" };
  if (alloc < qty)      return { label: "Partially Allocated",  cls: "status-pending" };
  return                       { label: "Allocated",            cls: "status-allocated" };
}

export default function Products() {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem("currentuser") || "null");

  const [products,  setProducts]  = useState([]);
  const [search,    setSearch]    = useState("");
  const [form,      setForm]      = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [saving,    setSaving]    = useState(false);
  const [loading,   setLoading]   = useState(true);
  const [alert,     setAlert]     = useState({ msg: "", type: "" });

  useEffect(() => { if (!user) { navigate("/login"); return; } load(); }, []);

  async function load() {
    setLoading(true);
    try {
      const res = await getProducts(user.email);
      setProducts(Array.isArray(res.data?.data) ? res.data.data : []);
    } catch { showAlert("Unable to load products.", "error"); }
    finally { setLoading(false); }
  }

  function showAlert(msg, type) {
    setAlert({ msg, type });
    setTimeout(() => setAlert({ msg: "", type: "" }), 4500);
  }

  function handleChange(e) {
    const { name, value } = e.target;
    setForm(prev => {
      const next = { ...prev, [name]: value };
      if (name === "size" && STANDARD_DIMS[value]) {
        const d = STANDARD_DIMS[value];
        next.length = d.length; next.breadth = d.breadth; next.height = d.height;
      }
      if (name === "size" && value === "Custom") {
        next.length = ""; next.breadth = ""; next.height = "";
      }
      return next;
    });
  }

  function validate() {
    if (!form.name.trim())                                                          return "Please enter the product name.";
    if (!form.category)                                                             return "Please select a product category.";
    if (!Number.isInteger(Number(form.quantity))   || Number(form.quantity)   < 1) return "Quantity must be a positive whole number.";
    if (!Number.isInteger(Number(form.itemsPerUnit))|| Number(form.itemsPerUnit)< 1)return "Items per unit must be a positive whole number.";
    if (!form.unit)                                                                 return "Please select a packaging unit.";
    if (!["Small","Medium","Large","Custom"].includes(form.size))                   return "Please select a valid product size.";
    if (!Number.isFinite(Number(form.length))  || Number(form.length)  <= 0)       return "All product dimensions must be greater than zero.";
    if (!Number.isFinite(Number(form.breadth)) || Number(form.breadth) <= 0)       return "All product dimensions must be greater than zero.";
    if (!Number.isFinite(Number(form.height))  || Number(form.height)  <= 0)       return "All product dimensions must be greater than zero.";
    if (!Number.isFinite(Number(form.weight))  || Number(form.weight)  <= 0)       return "Weight per unit must be greater than zero.";
    if (!["Yes","No"].includes(form.fragile))                                       return "Please select whether the product is fragile.";
    return null;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const err = validate();
    if (err) { showAlert(err, "warning"); return; }
    setSaving(true);
    try {
      const l = Number(form.length), b = Number(form.breadth), h = Number(form.height);
      const qty = Number(form.quantity), items = Number(form.itemsPerUnit);
      const volume = l * b * h;
      const payload = {
        name: form.name.trim(), category: form.category, quantity: qty,
        unit: form.unit, itemsPerUnit: items, size: form.size,
        length: l, breadth: b, height: h, volume,
        totalVolume: volume * qty * items,
        weight: Number(form.weight), fragile: form.fragile,
        userEmail: user.email.toLowerCase().trim(),
        date: editingId
          ? (products.find(p => p.id === editingId)?.date || new Date().toISOString())
          : new Date().toISOString(),
      };
      if (editingId) {
        await updateProduct(editingId, payload);
        showAlert("Product updated successfully.", "success");
      } else {
        await createProduct(payload);
        showAlert("Product added successfully.", "success");
      }
      resetForm();
      await load();
    } catch (err) {
      showAlert(err.response?.data?.message || "Could not save product.", "error");
    } finally { setSaving(false); }
  }

  function startEdit(id) {
    const p = products.find(x => x.id === id);
    if (!p) return;
    setEditingId(id);
    setForm({
      name: p.name || "", category: p.category || "", quantity: p.quantity ?? 1,
      unit: p.unit || "Pieces", itemsPerUnit: p.itemsPerUnit ?? 1,
      size: p.size || "", length: p.length ?? "", breadth: p.breadth ?? "",
      height: p.height ?? "", weight: p.weight ?? "", fragile: p.fragile || "No",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleDelete(id) {
    const p = products.find(x => x.id === id);
    if (!p || !window.confirm(`Delete "${p.name}"?`)) return;
    try {
      await deleteProduct(id, user.email);
      showAlert("Product deleted successfully.", "success");
      if (editingId === id) resetForm();
      await load();
    } catch (err) {
      showAlert(err.response?.data?.message || "Unable to delete product.", "error");
    }
  }

  function resetForm() { setForm(EMPTY_FORM); setEditingId(null); }

  const filtered = products.filter(p =>
    [p.name, p.category, p.unit, p.size, p.fragile, p.allocationStatus]
      .some(v => String(v ?? "").toLowerCase().includes(search.toLowerCase()))
  );

  const isCustom = form.size === "Custom";
  const unitLabel = form.unit.replace(/s$/, "");

  return (
    <>
      <Navbar active="products" />

      <div className="dashboard-container">
        {/* ── Page Intro ─────────────────────────────────────────────────── */}
        <div className="dashboard-intro">
          <span className="page-label">PRODUCT MASTER CATALOG</span>
          <h2>Product Management</h2>
          <p>Register SKUs, configure packaging dimensions, and monitor automated warehouse slot assignment.</p>
        </div>

        <AlertBanner msg={alert.msg} type={alert.type} />

        {/* ── Add / Edit Form ────────────────────────────────────────────── */}
        <div className="inventory-card" style={{ marginBottom: 28 }}>
          <div className="section-heading">
            <h2>{editingId ? "Edit Product" : "Add Product"}</h2>
            <p>Enter product specifications and storage volumetric properties.</p>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="form-grid">

              <div className="form-group">
                <label htmlFor="name">Product Name *</label>
                <input id="name" name="name" type="text" value={form.name} onChange={handleChange} placeholder="e.g. Dell UltraSharp Monitor" required />
              </div>

              <div className="form-group">
                <label htmlFor="category">Category *</label>
                <select id="category" name="category" value={form.category} onChange={handleChange} required>
                  <option value="">Select Category</option>
                  {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="quantity">Quantity *</label>
                <input id="quantity" name="quantity" type="number" min="1" step="1" value={form.quantity} onChange={handleChange} placeholder="e.g. 25" required />
              </div>

              <div className="form-group">
                <label htmlFor="unit">Packaging Unit *</label>
                <select id="unit" name="unit" value={form.unit} onChange={handleChange}>
                  {UNITS.map(u => <option key={u} value={u}>{u}</option>)}
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="itemsPerUnit">Items per {unitLabel} *</label>
                <input id="itemsPerUnit" name="itemsPerUnit" type="number" min="1" step="1" value={form.itemsPerUnit} onChange={handleChange} required />
              </div>

              <div className="form-group">
                <label htmlFor="size">Storage Size *</label>
                <select id="size" name="size" value={form.size} onChange={handleChange} required>
                  <option value="">Select Product Size</option>
                  <option value="Small">Small — 30 × 20 × 20 cm</option>
                  <option value="Medium">Medium — 60 × 40 × 40 cm</option>
                  <option value="Large">Large — 100 × 80 × 80 cm</option>
                  <option value="Custom">Custom Dimensions</option>
                </select>
              </div>

              <div className="size-info">
                <strong>Physical Storage Size:</strong> Standard sizes have predefined volumetric footprints. Select <em>Custom</em> only when the item requires custom dimensional measurements.
              </div>

              {/* Custom dimensions drawer — shown for Custom, read-only for standard sizes */}
              {form.size && (
                <div className="custom-dimensions" style={{ display: "block" }}>
                  <h3>{isCustom ? "Custom Physical Dimensions" : `${form.size} Dimensions`}</h3>
                  <p>
                    {isCustom
                      ? "Enter the exact outer packaging measurements for one unit."
                      : "Predefined dimensions for this size class."}
                  </p>
                  <div className="dimension-grid">
                    <div className="form-group">
                      <label htmlFor="length">Length (cm) *</label>
                      <input id="length" name="length" type="number" min="0.1" step="0.01" value={form.length} onChange={handleChange} placeholder="e.g. 45" readOnly={!isCustom} required />
                    </div>
                    <div className="form-group">
                      <label htmlFor="breadth">Breadth (cm) *</label>
                      <input id="breadth" name="breadth" type="number" min="0.1" step="0.01" value={form.breadth} onChange={handleChange} placeholder="e.g. 30" readOnly={!isCustom} required />
                    </div>
                    <div className="form-group">
                      <label htmlFor="height">Height (cm) *</label>
                      <input id="height" name="height" type="number" min="0.1" step="0.01" value={form.height} onChange={handleChange} placeholder="e.g. 15" readOnly={!isCustom} required />
                    </div>
                  </div>
                </div>
              )}

              <div className="form-group">
                <label htmlFor="weight">Weight per Unit (kg) *</label>
                <input id="weight" name="weight" type="number" min="0.01" step="0.01" value={form.weight} onChange={handleChange} placeholder="e.g. 4.5" required />
              </div>

              <div className="form-group">
                <label htmlFor="fragile">Fragile Item *</label>
                <select id="fragile" name="fragile" value={form.fragile} onChange={handleChange}>
                  <option value="No">No</option>
                  <option value="Yes">Yes (Requires Top Shelf / Gentle Packing)</option>
                </select>
              </div>

              <div className="full-width button-group">
                <button type="submit" className="btn add-btn" disabled={saving}>
                  {saving ? (editingId ? "Updating..." : "Saving...") : (editingId ? "Update Product" : "Add Product")}
                </button>
                {editingId && (
                  <button type="button" className="btn cancel-btn" style={{ display: "inline-flex" }} onClick={resetForm}>
                    Cancel Edit
                  </button>
                )}
              </div>

            </div>
          </form>
        </div>

        {/* ── Product Table ──────────────────────────────────────────────── */}
        <div className="inventory-card">
          <div className="products-top">
            <div className="section-heading" style={{ marginBottom: 0 }}>
              <h2>Product Inventory List</h2>
              <p>All registered warehouse SKU records and real-time slot occupancy status.</p>
            </div>
            <input
              type="text"
              className="search-input"
              placeholder="🔍 Search by name, category, unit..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>

          {loading ? (
            <p className="empty-message">Loading products...</p>
          ) : (
            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    {["Product Name","Category","Qty","Unit","Items/Unit","Size","Weight","Fragile","Dimensions","Status","Actions"].map(h => (
                      <th key={h}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filtered.length === 0 ? (
                    <tr>
                      <td colSpan={11} style={{ padding: 24, textAlign: "center", color: "var(--text-muted)" }}>
                        {search ? "No matching products found." : "No products added yet."}
                      </td>
                    </tr>
                  ) : filtered.map(p => {
                    const { label, cls } = statusClass(p);
                    const w = Number(p.weight || 0);
                    return (
                      <tr key={p.id}>
                        <td>{p.name}</td>
                        <td>{p.category}</td>
                        <td>{p.quantity}</td>
                        <td>{p.unit}</td>
                        <td>{p.itemsPerUnit}</td>
                        <td>{p.size}</td>
                        <td>{w % 1 === 0 ? w : w.toFixed(2)} kg</td>
                        <td>{p.fragile}</td>
                        <td style={{ whiteSpace: "nowrap" }}>
                          {Number(p.length || 0)} × {Number(p.breadth || 0)} × {Number(p.height || 0)} cm
                        </td>
                        <td><span className={cls}>{label}</span></td>
                        <td style={{ whiteSpace: "nowrap" }}>
                          <button className="edit-btn"   onClick={() => startEdit(p.id)}>Edit</button>
                          <button className="delete-btn" onClick={() => handleDelete(p.id)}>Delete</button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
