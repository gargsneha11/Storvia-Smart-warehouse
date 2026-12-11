import { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  getProducts,
  createProduct,
  updateProduct,
  deleteProduct,
} from "../services/api";
import { getStoredUser } from "../hooks/useAuth";
import PageLayout from "../components/layout/PageLayout";
import PageHeader from "../components/common/PageHeader";
import Card from "../components/common/Card";
import Input from "../components/common/Input";
import Select from "../components/common/Select";
import Button from "../components/common/Button";
import Badge from "../components/common/Badge";
import SearchBar from "../components/common/SearchBar";
import Loader from "../components/common/Loader";
import AlertBanner from "../components/common/AlertBanner";

const CATEGORIES = [
  "Laptop",
  "Mobile",
  "Monitor",
  "Keyboard",
  "Mouse",
  "Headphones",
  "Printer",
  "Router",
  "Cables",
  "Computer Accessories",
  "Other",
];
const UNITS = ["Pieces", "Boxes", "Sets", "Packs", "Cartons"];
const STANDARD_DIMS = {
  Small: { length: 30, breadth: 20, height: 20 },
  Medium: { length: 60, breadth: 40, height: 40 },
  Large: { length: 100, breadth: 80, height: 80 },
};
const EMPTY_FORM = {
  name: "",
  category: "",
  quantity: "",
  unit: "Pieces",
  itemsPerUnit: "1",
  size: "",
  length: "",
  breadth: "",
  height: "",
  weight: "",
  fragile: "No",
};

function getAllocationStatus(p) {
  const alloc = Number(p.allocatedQuantity) || 0;
  const qty = Number(p.quantity) || 0;
  if (alloc <= 0) return { label: "Pending", variant: "warning" };
  if (alloc < qty) return { label: "Partially Allocated", variant: "amber" };
  return { label: "Allocated", variant: "success" };
}

export default function Products() {
  const navigate = useNavigate();
  const alertTimer = useRef(null);

  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [alert, setAlert] = useState({ msg: "", type: "" });

  const showAlert = useCallback((msg, type) => {
    setAlert({ msg, type });
    if (alertTimer.current) clearTimeout(alertTimer.current);
    alertTimer.current = setTimeout(() => setAlert({ msg: "", type: "" }), 4500);
  }, []);

  const fetchProducts = useCallback(async () => {
    const user = getStoredUser();
    if (!user) {
      navigate("/login");
      return;
    }
    try {
      const res = await getProducts(user.email);
      setProducts(Array.isArray(res.data?.data) ? res.data.data : []);
    } catch {
      showAlert("Unable to load products.", "error");
    } finally {
      setLoading(false);
    }
  }, [navigate, showAlert]);

  const load = useCallback(async () => {
    setLoading(true);
    await fetchProducts();
  }, [fetchProducts]);

  useEffect(() => {
    const user = getStoredUser();
    if (!user) {
      navigate("/login");
      return;
    }
    let cancelled = false;
    getProducts(user.email)
      .then((res) => {
        if (!cancelled) {
          setProducts(Array.isArray(res.data?.data) ? res.data.data : []);
        }
      })
      .catch(() => {
        if (!cancelled) showAlert("Unable to load products.", "error");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
      if (alertTimer.current) clearTimeout(alertTimer.current);
    };
  }, [navigate, showAlert]);

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => {
      const next = { ...prev, [name]: value };
      if (name === "size" && STANDARD_DIMS[value]) {
        const d = STANDARD_DIMS[value];
        next.length = d.length;
        next.breadth = d.breadth;
        next.height = d.height;
      }
      if (name === "size" && value === "Custom") {
        next.length = "";
        next.breadth = "";
        next.height = "";
      }
      return next;
    });
  }

  function validate() {
    if (!form.name.trim()) return "Please enter the product name.";
    if (!form.category) return "Please select a product category.";
    if (!Number.isInteger(Number(form.quantity)) || Number(form.quantity) < 1)
      return "Quantity must be a positive whole number.";
    if (
      !Number.isInteger(Number(form.itemsPerUnit)) ||
      Number(form.itemsPerUnit) < 1
    )
      return "Items per unit must be a positive whole number.";
    if (!form.unit) return "Please select a packaging unit.";
    if (!["Small", "Medium", "Large", "Custom"].includes(form.size))
      return "Please select a valid product size.";
    if (!Number.isFinite(Number(form.length)) || Number(form.length) <= 0)
      return "All product dimensions must be greater than zero.";
    if (!Number.isFinite(Number(form.breadth)) || Number(form.breadth) <= 0)
      return "All product dimensions must be greater than zero.";
    if (!Number.isFinite(Number(form.height)) || Number(form.height) <= 0)
      return "All product dimensions must be greater than zero.";
    if (!Number.isFinite(Number(form.weight)) || Number(form.weight) <= 0)
      return "Weight per unit must be greater than zero.";
    if (!["Yes", "No"].includes(form.fragile))
      return "Please select whether the product is fragile.";
    return null;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const user = getStoredUser();
    if (!user) {
      navigate("/login");
      return;
    }

    const err = validate();
    if (err) {
      showAlert(err, "warning");
      return;
    }

    setSaving(true);
    try {
      const l = Number(form.length);
      const b = Number(form.breadth);
      const h = Number(form.height);
      const qty = Number(form.quantity);
      const items = Number(form.itemsPerUnit);
      const volume = l * b * h;
      const payload = {
        name: form.name.trim(),
        category: form.category,
        quantity: qty,
        unit: form.unit,
        itemsPerUnit: items,
        size: form.size,
        length: l,
        breadth: b,
        height: h,
        volume,
        totalVolume: volume * qty * items,
        weight: Number(form.weight),
        fragile: form.fragile,
        userEmail: user.email.toLowerCase().trim(),
        date: editingId
          ? products.find((p) => p.id === editingId)?.date ||
            new Date().toISOString()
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
      showAlert(
        err.response?.data?.message || "Could not save product.",
        "error"
      );
    } finally {
      setSaving(false);
    }
  }

  function startEdit(id) {
    const p = products.find((x) => x.id === id);
    if (!p) return;
    setEditingId(id);
    setForm({
      name: p.name || "",
      category: p.category || "",
      quantity: p.quantity ?? 1,
      unit: p.unit || "Pieces",
      itemsPerUnit: p.itemsPerUnit ?? 1,
      size: p.size || "",
      length: p.length ?? "",
      breadth: p.breadth ?? "",
      height: p.height ?? "",
      weight: p.weight ?? "",
      fragile: p.fragile || "No",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleDelete(id) {
    const user = getStoredUser();
    const p = products.find((x) => x.id === id);
    if (!user || !p || !window.confirm(`Delete "${p.name}"?`)) return;
    try {
      await deleteProduct(id, user.email);
      showAlert("Product deleted successfully.", "success");
      if (editingId === id) resetForm();
      await load();
    } catch (err) {
      showAlert(
        err.response?.data?.message || "Unable to delete product.",
        "error"
      );
    }
  }

  function resetForm() {
    setForm(EMPTY_FORM);
    setEditingId(null);
  }

  const filtered = products.filter((p) => {
    const matchesSearch = [
      p.name,
      p.category,
      p.unit,
      p.size,
      p.fragile,
      p.allocationStatus,
    ].some((v) => String(v ?? "").toLowerCase().includes(search.toLowerCase()));

    if (!matchesSearch) return false;
    if (statusFilter === "All") return true;
    return getAllocationStatus(p).label === statusFilter;
  });

  const isCustom = form.size === "Custom";
  const unitLabel = form.unit.replace(/s$/, "");

  return (
    <PageLayout active="products">
      <PageHeader
        label="PRODUCT MASTER CATALOG"
        title="Product Management"
        description="Register SKUs, configure packaging dimensions, and monitor automated warehouse slot assignment."
      />

      <AlertBanner
        msg={alert.msg}
        type={alert.type}
        onClose={() => setAlert({ msg: "", type: "" })}
      />

      {/* Add / Edit Form */}
      <Card className="mb-7">
        <div className="mb-5">
          <h2 className="text-lg font-bold text-primary">
            {editingId ? "Edit Product" : "Add Product"}
          </h2>
          <p className="text-sm text-slate-600">
            Enter product specifications and storage volumetric properties.
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <Input
              label="Product Name"
              id="name"
              name="name"
              type="text"
              value={form.name}
              onChange={handleChange}
              placeholder="e.g. Dell UltraSharp Monitor"
              required
            />

            <Select
              label="Category"
              id="category"
              name="category"
              value={form.category}
              onChange={handleChange}
              placeholder="Select Category"
              options={CATEGORIES}
              required
            />

            <Input
              label="Quantity"
              id="quantity"
              name="quantity"
              type="number"
              min="1"
              step="1"
              value={form.quantity}
              onChange={handleChange}
              placeholder="e.g. 25"
              required
            />

            <Select
              label="Packaging Unit"
              id="unit"
              name="unit"
              value={form.unit}
              onChange={handleChange}
              options={UNITS}
              required
            />

            <Input
              label={`Items per ${unitLabel}`}
              id="itemsPerUnit"
              name="itemsPerUnit"
              type="number"
              min="1"
              step="1"
              value={form.itemsPerUnit}
              onChange={handleChange}
              required
            />

            <Select
              label="Storage Size"
              id="size"
              name="size"
              value={form.size}
              onChange={handleChange}
              placeholder="Select Product Size"
              required
            >
              <option value="Small">Small — 30 × 20 × 20 cm</option>
              <option value="Medium">Medium — 60 × 40 × 40 cm</option>
              <option value="Large">Large — 100 × 80 × 80 cm</option>
              <option value="Custom">Custom Dimensions</option>
            </Select>

            <div className="md:col-span-2 bg-bg-body border border-slate-200 rounded-xl px-4.5 py-3.5 text-[13.5px] text-slate-600 leading-relaxed">
              <strong className="text-primary">Physical Storage Size:</strong>{" "}
              Standard sizes have predefined volumetric footprints. Select{" "}
              <em>Custom</em> only when the item requires custom dimensional
              measurements.
            </div>

            {form.size && (
              <div className="md:col-span-2 bg-accent-subtle/80 border border-amber-300/70 rounded-xl p-5">
                <h3 className="text-[15px] font-bold text-accent-text mb-1">
                  {isCustom
                    ? "Custom Physical Dimensions"
                    : `${form.size} Dimensions`}
                </h3>
                <p className="text-[13px] text-slate-600 mb-3.5">
                  {isCustom
                    ? "Enter the exact outer packaging measurements for one unit."
                    : "Predefined dimensions for this size class."}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  <Input
                    label="Length (cm)"
                    id="length"
                    name="length"
                    type="number"
                    min="0.1"
                    step="0.01"
                    value={form.length}
                    onChange={handleChange}
                    placeholder="e.g. 45"
                    readOnly={!isCustom}
                    required
                  />
                  <Input
                    label="Breadth (cm)"
                    id="breadth"
                    name="breadth"
                    type="number"
                    min="0.1"
                    step="0.01"
                    value={form.breadth}
                    onChange={handleChange}
                    placeholder="e.g. 30"
                    readOnly={!isCustom}
                    required
                  />
                  <Input
                    label="Height (cm)"
                    id="height"
                    name="height"
                    type="number"
                    min="0.1"
                    step="0.01"
                    value={form.height}
                    onChange={handleChange}
                    placeholder="e.g. 15"
                    readOnly={!isCustom}
                    required
                  />
                </div>
              </div>
            )}

            <Input
              label="Weight per Unit (kg)"
              id="weight"
              name="weight"
              type="number"
              min="0.01"
              step="0.01"
              value={form.weight}
              onChange={handleChange}
              placeholder="e.g. 4.5"
              required
            />

            <Select
              label="Fragile Item"
              id="fragile"
              name="fragile"
              value={form.fragile}
              onChange={handleChange}
              required
            >
              <option value="No">No</option>
              <option value="Yes">
                Yes (Requires Top Shelf / Gentle Packing)
              </option>
            </Select>

            <div className="md:col-span-2 flex flex-wrap items-center gap-3 pt-1">
              <Button type="submit" loading={saving}>
                {saving
                  ? editingId
                    ? "Updating..."
                    : "Saving..."
                  : editingId
                    ? "Update Product"
                    : "Add Product"}
              </Button>
              {editingId && (
                <Button type="button" variant="subtle" onClick={resetForm}>
                  Cancel Edit
                </Button>
              )}
            </div>
          </div>
        </form>
      </Card>

      {/* Product Table */}
      <Card>
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-5">
          <div>
            <h2 className="text-lg font-bold text-primary">
              Product Inventory List
            </h2>
            <p className="text-sm text-slate-600">
              All registered warehouse SKU records and real-time slot occupancy
              status.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <select
              aria-label="Filter by allocation status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-10.5 px-3 rounded-lg border border-slate-300 bg-white text-sm font-medium text-primary focus:outline-none focus:border-accent focus:ring-3 focus:ring-accent/20"
            >
              <option value="All">All Statuses</option>
              <option value="Allocated">Allocated</option>
              <option value="Partially Allocated">Partially Allocated</option>
              <option value="Pending">Pending</option>
            </select>
            <SearchBar
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, category, unit..."
            />
          </div>
        </div>

        {loading ? (
          <Loader label="Loading products..." />
        ) : (
          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full min-w-[950px] border-collapse text-left text-[13.5px]">
              <thead>
                <tr className="bg-slate-100 border-b border-slate-200 text-primary text-[11.5px] font-bold uppercase tracking-wider">
                  {[
                    "Product Name",
                    "Category",
                    "Qty",
                    "Unit",
                    "Items/Unit",
                    "Size",
                    "Weight",
                    "Fragile",
                    "Dimensions",
                    "Status",
                    "Actions",
                  ].map((h) => (
                    <th key={h} className="px-4 py-3.5 whitespace-nowrap">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filtered.length === 0 ? (
                  <tr>
                    <td
                      colSpan={11}
                      className="py-8 px-4 text-center text-slate-400"
                    >
                      {search || statusFilter !== "All"
                        ? "No matching products found."
                        : "No products added yet."}
                    </td>
                  </tr>
                ) : (
                  filtered.map((p) => {
                    const { label, variant } = getAllocationStatus(p);
                    const w = Number(p.weight || 0);
                    return (
                      <tr
                        key={p.id}
                        className="odd:bg-white even:bg-slate-50/50 hover:bg-amber-50/60 transition-colors"
                      >
                        <td className="px-4 py-3 font-bold text-primary">
                          {p.name}
                        </td>
                        <td className="px-4 py-3 text-slate-600">
                          {p.category}
                        </td>
                        <td className="px-4 py-3 text-slate-600 tabular-nums">
                          {p.quantity}
                        </td>
                        <td className="px-4 py-3 text-slate-600">{p.unit}</td>
                        <td className="px-4 py-3 text-slate-600 tabular-nums">
                          {p.itemsPerUnit}
                        </td>
                        <td className="px-4 py-3 text-slate-600">{p.size}</td>
                        <td className="px-4 py-3 text-slate-600 tabular-nums whitespace-nowrap">
                          {w % 1 === 0 ? w : w.toFixed(2)} kg
                        </td>
                        <td className="px-4 py-3 text-slate-600">
                          {p.fragile}
                        </td>
                        <td className="px-4 py-3 text-slate-600 tabular-nums whitespace-nowrap">
                          {Number(p.length || 0)} × {Number(p.breadth || 0)} ×{" "}
                          {Number(p.height || 0)} cm
                        </td>
                        <td className="px-4 py-3">
                          <Badge variant={variant} size="sm">
                            {label}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <Button
                              size="xs"
                              variant="warningSoft"
                              onClick={() => startEdit(p.id)}
                            >
                              Edit
                            </Button>
                            <Button
                              size="xs"
                              variant="danger"
                              onClick={() => handleDelete(p.id)}
                            >
                              Delete
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </PageLayout>
  );
}
