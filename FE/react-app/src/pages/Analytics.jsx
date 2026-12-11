import { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Chart, registerables } from "chart.js";
import { getProducts, getSlots } from "../services/api";
import { getStoredUser } from "../hooks/useAuth";
import PageLayout from "../components/layout/PageLayout";
import PageHeader from "../components/common/PageHeader";
import Card from "../components/common/Card";
import Badge from "../components/common/Badge";
import Button from "../components/common/Button";
import Loader from "../components/common/Loader";
import AlertBanner from "../components/common/AlertBanner";
import EmptyState from "../components/common/EmptyState";

Chart.register(...registerables);

function getNumber(v) {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}
function getQuantity(p) {
  return Math.max(0, getNumber(p.quantity));
}
function getAllocatedQty(p) {
  return Math.min(getQuantity(p), Math.max(0, getNumber(p.allocatedQuantity)));
}
function getRemainingQty(p) {
  return Math.max(getQuantity(p) - getAllocatedQty(p), 0);
}
function getCapacity(s) {
  return Math.max(0, getNumber(s.volume));
}
function getUsed(s) {
  return Math.min(getCapacity(s), Math.max(0, getNumber(s.usedVolume)));
}
function getState(s) {
  return getUsed(s) > 0 ||
    s.productId ||
    s.productName ||
    getNumber(s.productQuantity) > 0
    ? "Occupied"
    : "Empty";
}
function fmtVol(v) {
  return `${getNumber(v).toLocaleString(undefined, { maximumFractionDigits: 2 })} cm³`;
}

function getAllocationTotals(products) {
  let allocated = 0;
  let pending = 0;
  let notAllocated = 0;
  products.forEach((p) => {
    const qty = getQuantity(p);
    const assigned = getAllocatedQty(p);
    const rem = Math.max(qty - assigned, 0);
    allocated += assigned;
    if (assigned === 0) notAllocated += rem;
    else if (rem > 0) pending += rem;
  });
  return { allocated, pending, notAllocated };
}

function slotAnalysis(slots, size) {
  const ss = slots.filter(
    (s) => (s.size || "").toLowerCase() === size.toLowerCase()
  );
  const total = ss.length;
  const occupied = ss.filter((s) => getState(s) === "Occupied").length;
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
  return [
    headers.map(csvValue).join(","),
    ...rows.map((r) => r.map(csvValue).join(",")),
  ].join("\r\n");
}
function downloadCSV(content, filename) {
  const blob = new Blob(["\uFEFF", content], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function datestamp() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

const SLOT_BADGE_VARIANTS = {
  Large: "purple",
  Medium: "amber",
  Small: "info",
  Custom: "fuchsia",
};

function SectionHeading({ label, title }) {
  return (
    <div className="mb-5">
      <Badge variant="amber" size="xs" rounded="md" className="mb-1.5">
        {label}
      </Badge>
      <h2 className="text-xl font-extrabold text-primary tracking-tight">
        {title}
      </h2>
    </div>
  );
}

export default function Analytics() {
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [slots, setSlots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const categoryRef = useRef(null);
  const allocationRef = useRef(null);
  const utilizationRef = useRef(null);
  const categoryChart = useRef(null);
  const allocationChart = useRef(null);
  const utilizationChart = useRef(null);

  const fetchAnalytics = useCallback(async () => {
    const user = getStoredUser();
    if (!user) {
      navigate("/login");
      return;
    }
    try {
      const [pr, sr] = await Promise.all([
        getProducts(user.email),
        getSlots(user.email),
      ]);
      const p = Array.isArray(pr.data?.data) ? pr.data.data : [];
      const s = Array.isArray(sr.data?.data) ? sr.data.data : [];
      setProducts(p);
      setSlots(s);
      setError("");
    } catch (e) {
      setError(e.response?.data?.message || "Could not load analytics data.");
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    await fetchAnalytics();
  }, [fetchAnalytics]);

  useEffect(() => {
    const user = getStoredUser();
    if (!user) {
      navigate("/login");
      return;
    }
    let cancelled = false;
    Promise.all([getProducts(user.email), getSlots(user.email)])
      .then(([pr, sr]) => {
        if (cancelled) return;
        setProducts(Array.isArray(pr.data?.data) ? pr.data.data : []);
        setSlots(Array.isArray(sr.data?.data) ? sr.data.data : []);
        setError("");
      })
      .catch((e) => {
        if (cancelled) return;
        setError(e.response?.data?.message || "Could not load analytics data.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [navigate]);

  const renderCharts = useCallback(() => {
    categoryChart.current?.destroy();
    allocationChart.current?.destroy();
    utilizationChart.current?.destroy();

    if (categoryRef.current) {
      const cats = {};
      products.forEach((p) => {
        const c = p.category || "Other";
        cats[c] = (cats[c] || 0) + getQuantity(p);
      });
      const labels = Object.keys(cats).length ? Object.keys(cats) : ["No Data"];
      const values = Object.values(cats).length ? Object.values(cats) : [0];
      const ctx = categoryRef.current.getContext("2d");
      const grad = ctx.createLinearGradient(0, 0, 0, 300);
      grad.addColorStop(0, "#fbbf24");
      grad.addColorStop(1, "#f59e0b");
      categoryChart.current = new Chart(categoryRef.current, {
        type: "bar",
        data: {
          labels,
          datasets: [
            {
              label: "Quantity",
              data: values,
              backgroundColor: grad,
              borderColor: "#d97706",
              borderWidth: 1,
              borderRadius: 8,
              borderSkipped: false,
              barPercentage: 0.62,
              categoryPercentage: 0.72,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false } },
          scales: {
            x: {
              grid: { display: false },
              border: { display: false },
              ticks: { color: "#64748b", font: { size: 12, weight: "600" } },
            },
            y: {
              beginAtZero: true,
              border: { display: false },
              grid: { color: "#e5e7eb" },
              ticks: { color: "#64748b", padding: 10, precision: 0 },
            },
          },
        },
      });
    }

    if (allocationRef.current) {
      const t = getAllocationTotals(products);
      allocationChart.current = new Chart(allocationRef.current, {
        type: "doughnut",
        data: {
          labels: [
            "Allocated Units",
            "Pending Units",
            "Not Allocated Units",
          ],
          datasets: [
            {
              data: [t.allocated, t.pending, t.notAllocated],
              backgroundColor: ["#10b981", "#f59e0b", "#ef4444"],
              borderColor: "#ffffff",
              borderWidth: 4,
              hoverOffset: 8,
              spacing: 3,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: "68%",
          plugins: {
            legend: {
              position: "bottom",
              labels: {
                usePointStyle: true,
                pointStyle: "circle",
                padding: 18,
                color: "#475569",
                font: { size: 12, weight: "600" },
              },
            },
          },
        },
      });
    }

    if (utilizationRef.current) {
      const chartSizes = ["Large", "Medium", "Small", "Custom"];
      const vals = chartSizes.map((sz) => {
        const ss = slots.filter(
          (s) => (s.size || "").toLowerCase() === sz.toLowerCase()
        );
        const cap = ss.reduce((a, s) => a + getCapacity(s), 0);
        const used = ss.reduce((a, s) => a + getUsed(s), 0);
        return cap > 0
          ? Number(Math.min(100, (used / cap) * 100).toFixed(1))
          : 0;
      });
      utilizationChart.current = new Chart(utilizationRef.current, {
        type: "bar",
        data: {
          labels: chartSizes,
          datasets: [
            {
              label: "Utilization",
              data: vals,
              backgroundColor: ["#f59e0b", "#fbbf24", "#fcd34d", "#fde68a"],
              borderColor: ["#d97706", "#d97706", "#d97706", "#d97706"],
              borderWidth: 1,
              borderRadius: 10,
              borderSkipped: false,
              barPercentage: 0.55,
              categoryPercentage: 0.72,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { display: false },
            tooltip: {
              callbacks: { label: (ctx) => ` Utilization: ${ctx.parsed.y}%` },
            },
          },
          scales: {
            x: {
              grid: { display: false },
              border: { display: false },
              ticks: { color: "#475569", font: { size: 12, weight: "700" } },
            },
            y: {
              beginAtZero: true,
              max: 100,
              border: { display: false },
              grid: { color: "#e5e7eb" },
              ticks: {
                stepSize: 20,
                color: "#64748b",
                padding: 10,
                callback: (v) => `${v}%`,
              },
            },
          },
        },
      });
    }
  }, [products, slots]);

  useEffect(() => {
    if (loading) return;
    renderCharts();
    return () => {
      categoryChart.current?.destroy();
      allocationChart.current?.destroy();
      utilizationChart.current?.destroy();
    };
  }, [loading, renderCharts]);

  function handleExportProducts() {
    if (!products.length) {
      setNotice("No products to export.");
      return;
    }
    const headers = [
      "Product Name",
      "Category",
      "Quantity",
      "Weight (kg)",
      "Size",
      "Allocated Quantity",
      "Remaining Quantity",
      "Allocation Status",
    ];
    const rows = products.map((p) => {
      const qty = getQuantity(p);
      const alloc = getAllocatedQty(p);
      const rem = getRemainingQty(p);
      const status =
        alloc === 0
          ? "Not Allocated"
          : rem === 0
            ? "Fully Allocated"
            : "Partially Allocated";
      return [
        p.name || "",
        p.category || "Other",
        qty,
        getNumber(p.weight),
        p.size || "",
        alloc,
        rem,
        status,
      ];
    });
    downloadCSV(
      createCSV(headers, rows),
      `storvia-products-${datestamp()}.csv`
    );
  }

  function handleExportSlots() {
    if (!slots.length) {
      setNotice("No slots to export.");
      return;
    }
    const headers = [
      "Slot ID",
      "Slot Type",
      "Length (cm)",
      "Breadth (cm)",
      "Height (cm)",
      "Capacity (cm³)",
      "Used Space (cm³)",
      "Available Space (cm³)",
      "Utilization (%)",
      "Slot State",
      "Product ID",
      "Product Name",
      "Product Quantity",
    ];
    const rows = slots.map((s) => {
      const cap = getCapacity(s);
      const used = getUsed(s);
      return [
        s.id || "",
        s.size || "",
        getNumber(s.length),
        getNumber(s.breadth),
        getNumber(s.height),
        cap,
        used,
        Math.max(cap - used, 0),
        (cap > 0 ? Math.min(100, (used / cap) * 100) : 0).toFixed(1),
        getState(s),
        s.productId || "",
        s.productName || "",
        getNumber(s.productQuantity),
      ];
    });
    downloadCSV(
      createCSV(headers, rows),
      `storvia-warehouse-slots-${datestamp()}.csv`
    );
  }

  const totals = getAllocationTotals(products);
  const totalVol = slots.reduce((a, s) => a + getCapacity(s), 0);
  const usedVol = slots.reduce((a, s) => a + getUsed(s), 0);
  const sizes = ["Large", "Medium", "Small", "Custom"];
  const pendingProducts = products.filter((p) => getRemainingQty(p) > 0);
  const hasAllocationData =
    totals.allocated + totals.pending + totals.notAllocated > 0;

  const insights = [];
  if (products.length === 0 && slots.length === 0) {
    insights.push({
      title: "No insights available",
      text: "Add products and warehouse slots to generate insights.",
    });
  } else {
    const util = totalVol > 0 ? (usedVol / totalVol) * 100 : 0;
    if (totalVol === 0)
      insights.push({
        title: "No slot capacity available",
        text: "Add warehouse slots to calculate space utilization.",
      });
    else if (util >= 80)
      insights.push({
        title: "Warehouse is highly utilized",
        text: "Your warehouse is using at least 80% of its total volume.",
      });
    else if (util >= 50)
      insights.push({
        title: "Warehouse utilization is moderate",
        text: "Your warehouse is using between 50% and 80% of its total volume.",
      });
    else
      insights.push({
        title: "Warehouse has available space",
        text: "A significant amount of warehouse volume is still available.",
      });
    const pendingQty = products.reduce((a, p) => a + getRemainingQty(p), 0);
    if (pendingQty > 0)
      insights.push({
        title: "Pending allocation detected",
        text: `${pendingQty} product unit(s) still require warehouse space.`,
      });
    else if (products.length > 0)
      insights.push({
        title: "All products allocated",
        text: "All current product quantities are marked as allocated.",
      });
    const emptySlots = slots.filter((s) => getState(s) === "Empty").length;
    if (emptySlots > 0)
      insights.push({
        title: "Empty slots available",
        text: `${emptySlots} warehouse slot(s) are currently empty.`,
      });
  }

  let mostUtilized = "-";
  let highestUtil = -1;
  sizes.forEach((sz) => {
    const ss = slots.filter(
      (s) => (s.size || "").toLowerCase() === sz.toLowerCase()
    );
    const cap = ss.reduce((a, s) => a + getCapacity(s), 0);
    const used = ss.reduce((a, s) => a + getUsed(s), 0);
    if (cap > 0) {
      const u = (used / cap) * 100;
      if (u > highestUtil) {
        highestUtil = u;
        mostUtilized = sz;
      }
    }
  });

  return (
    <PageLayout active="analytics">
      <PageHeader
        label="ANALYTICS"
        title="Warehouse Analytics"
        description="Insights and statistics about your warehouse inventory and slot utilization."
      />

      <AlertBanner msg={error} type="error" onClose={() => setError("")} />
      <AlertBanner msg={notice} type="warning" onClose={() => setNotice("")} />

      {/* CSV Export */}
      <Card
        padding="sm"
        className="mb-8 flex flex-col md:flex-row md:items-center md:justify-between gap-4"
      >
        <div className="flex items-center gap-3.5">
          <div
            className="w-10 h-10 rounded-xl bg-accent-subtle border border-amber-300/60 flex items-center justify-center text-lg shrink-0"
            aria-hidden="true"
          >
            📊
          </div>
          <div>
            <h3 className="text-[15px] font-bold text-primary">Export Data</h3>
            <p className="text-[13px] text-slate-600 leading-snug">
              Download your products or warehouse slots as a CSV file.
            </p>
          </div>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
          <Button
            size="sm"
            variant="primary"
            onClick={handleExportProducts}
            disabled={loading}
          >
            ⬇ Export Products
          </Button>
          <Button
            size="sm"
            variant="subtle"
            onClick={handleExportSlots}
            disabled={loading}
          >
            ⬇ Export Slots
          </Button>
        </div>
      </Card>

      {loading ? (
        <Loader label="Loading analytics data..." />
      ) : (
        <>
          {/* Product Analysis */}
          <section className="mb-9">
            <SectionHeading
              label="PRODUCT ANALYSIS"
              title="Allocation & Characteristics"
            />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <Card padding="md">
                <h3 className="text-base font-bold text-primary mb-4">
                  Allocation Summary
                </h3>
                <div className="flex flex-col gap-2.5">
                  <div className="flex items-center justify-between px-4 py-3 bg-bg-body border border-slate-200 rounded-xl">
                    <span className="text-[13.5px] font-semibold text-slate-600">
                      Allocated Units
                    </span>
                    <strong className="text-[17px] font-extrabold text-emerald-700 tabular-nums">
                      {totals.allocated}
                    </strong>
                  </div>
                  <div className="flex items-center justify-between px-4 py-3 bg-bg-body border border-slate-200 rounded-xl">
                    <span className="text-[13.5px] font-semibold text-slate-600">
                      Partially Pending Units
                    </span>
                    <strong className="text-[17px] font-extrabold text-amber-700 tabular-nums">
                      {totals.pending}
                    </strong>
                  </div>
                  <div className="flex items-center justify-between px-4 py-3 bg-bg-body border border-slate-200 rounded-xl">
                    <span className="text-[13.5px] font-semibold text-slate-600">
                      Not Allocated Units
                    </span>
                    <strong className="text-[17px] font-extrabold text-red-700 tabular-nums">
                      {totals.notAllocated}
                    </strong>
                  </div>
                </div>
              </Card>

              <Card padding="md">
                <h3 className="text-base font-bold text-primary mb-4">
                  Product Characteristics
                </h3>
                <div className="flex flex-col gap-2.5">
                  <div className="flex items-center justify-between px-4 py-3 bg-bg-body border border-slate-200 rounded-xl">
                    <span className="text-[13.5px] font-semibold text-slate-600">
                      Fragile Units
                    </span>
                    <strong className="text-[17px] font-extrabold text-primary tabular-nums">
                      {products.reduce(
                        (a, p) =>
                          a +
                          (String(p.fragile || "").toLowerCase() === "yes"
                            ? getQuantity(p)
                            : 0),
                        0
                      )}
                    </strong>
                  </div>
                  <div className="flex items-center justify-between px-4 py-3 bg-bg-body border border-slate-200 rounded-xl">
                    <span className="text-[13.5px] font-semibold text-slate-600">
                      Non-Fragile Units
                    </span>
                    <strong className="text-[17px] font-extrabold text-primary tabular-nums">
                      {products.reduce(
                        (a, p) =>
                          a +
                          (String(p.fragile || "").toLowerCase() !== "yes"
                            ? getQuantity(p)
                            : 0),
                        0
                      )}
                    </strong>
                  </div>
                  <div className="flex items-center justify-between px-4 py-3 bg-bg-body border border-slate-200 rounded-xl">
                    <span className="text-[13.5px] font-semibold text-slate-600">
                      Total Inventory Weight
                    </span>
                    <strong className="text-[17px] font-extrabold text-primary tabular-nums">
                      {products
                        .reduce(
                          (a, p) =>
                            a +
                            getQuantity(p) * Math.max(0, getNumber(p.weight)),
                          0
                        )
                        .toFixed(2)}{" "}
                      kg
                    </strong>
                  </div>
                </div>
              </Card>
            </div>
          </section>

          {/* Charts */}
          <section className="mb-9">
            <SectionHeading label="CHARTS" title="Visual Analytics" />
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <Card hoverable padding="sm">
                <div className="mb-3">
                  <h3 className="text-[15px] font-extrabold text-primary">
                    Products by Category
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Total quantity per category
                  </p>
                </div>
                <div className="relative w-full h-52 sm:h-56">
                  <canvas ref={categoryRef} />
                </div>
              </Card>

              <Card hoverable padding="sm">
                <div className="mb-3">
                  <h3 className="text-[15px] font-extrabold text-primary">
                    Allocation Status
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Distribution of allocated vs pending units
                  </p>
                </div>
                <div className="relative w-full h-52 sm:h-56">
                  {hasAllocationData ? (
                    <canvas ref={allocationRef} />
                  ) : (
                    <div className="h-full flex items-center justify-center text-sm text-slate-400">
                      No product quantities to visualize yet.
                    </div>
                  )}
                </div>
              </Card>

              <Card hoverable padding="sm" className="lg:col-span-2">
                <div className="mb-3">
                  <h3 className="text-[15px] font-extrabold text-primary">
                    Slot Utilization by Type
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Percentage of capacity used per slot size
                  </p>
                </div>
                <div className="relative w-full h-52 sm:h-60">
                  <canvas ref={utilizationRef} />
                </div>
              </Card>
            </div>
          </section>

          {/* Slot Analysis */}
          <section className="mb-9">
            <SectionHeading
              label="SLOT ANALYSIS"
              title="Warehouse Slot Breakdown"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4.5">
              {sizes.map((sz) => {
                const a = slotAnalysis(slots, sz);
                return (
                  <Card key={sz} hoverable padding="md" className="flex flex-col">
                    <Badge
                      variant={SLOT_BADGE_VARIANTS[sz] || "neutral"}
                      size="xs"
                      rounded="md"
                      className="self-start mb-2"
                    >
                      {sz}
                    </Badge>
                    <h3 className="text-base font-extrabold text-primary mb-3.5">
                      {sz} Slots
                    </h3>
                    <div className="divide-y divide-slate-200 text-[13px]">
                      <div className="flex items-center justify-between py-2">
                        <span className="text-slate-500">Total</span>
                        <strong className="font-bold text-primary tabular-nums">
                          {a.total}
                        </strong>
                      </div>
                      <div className="flex items-center justify-between py-2">
                        <span className="text-slate-500">Occupied</span>
                        <strong className="font-bold text-primary tabular-nums">
                          {a.occupied}
                        </strong>
                      </div>
                      <div className="flex items-center justify-between py-2">
                        <span className="text-slate-500">Empty</span>
                        <strong className="font-bold text-primary tabular-nums">
                          {a.empty}
                        </strong>
                      </div>
                    </div>

                    <div className="mt-auto pt-4">
                      <div className="flex items-center justify-between text-xs font-bold text-slate-600 mb-1.5">
                        <span>Utilization</span>
                        <strong className="text-amber-700 tabular-nums">
                          {a.utilization.toFixed(1)}%
                        </strong>
                      </div>
                      <div className="w-full h-3 bg-slate-200 rounded-full overflow-hidden p-0.5">
                        <div
                          className="h-full bg-linear-to-r from-accent to-accent-hover rounded-full transition-all duration-500"
                          style={{ width: `${a.utilization}%` }}
                        />
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          </section>

          {/* Space Summary */}
          <section className="mb-9">
            <SectionHeading
              label="SPACE SUMMARY"
              title="Total Warehouse Space"
            />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <Card padding="md" className="flex flex-col gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Used Space
                </span>
                <strong className="text-2xl font-extrabold text-primary tabular-nums">
                  {fmtVol(usedVol)}
                </strong>
              </Card>
              <Card padding="md" className="flex flex-col gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Available Space
                </span>
                <strong className="text-2xl font-extrabold text-primary tabular-nums">
                  {fmtVol(Math.max(totalVol - usedVol, 0))}
                </strong>
              </Card>
              <Card padding="md" className="flex flex-col gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Most Utilized Slot Type
                </span>
                <strong className="text-2xl font-extrabold text-primary">
                  {mostUtilized}
                </strong>
              </Card>
            </div>
          </section>

          {/* Pending Products */}
          <section className="mb-9">
            <SectionHeading
              label="PENDING"
              title="Products Awaiting Allocation"
            />
            <div className="flex flex-col gap-2.5">
              {pendingProducts.length === 0 ? (
                <EmptyState
                  icon="✅"
                  title="No pending products"
                  description="All registered products are currently allocated to warehouse slots."
                />
              ) : (
                pendingProducts.map((p) => (
                  <div
                    key={p.id}
                    className="bg-white border border-slate-200 border-l-4 border-l-accent rounded-xl px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 shadow-2xs"
                  >
                    <div>
                      <div className="font-bold text-primary text-[15px]">
                        {p.name || "Unnamed product"}
                      </div>
                      <div className="text-[13px] text-slate-500 mt-0.5">
                        Category: {p.category || "Other"}
                      </div>
                    </div>
                    <Badge variant="amber" size="sm" className="self-start sm:self-center">
                      {getRemainingQty(p)} remaining
                    </Badge>
                  </div>
                ))
              )}
            </div>
          </section>

          {/* Insights */}
          <section className="mb-8">
            <SectionHeading label="INSIGHTS" title="Warehouse Insights" />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {insights.map((ins, i) => (
                <div
                  key={i}
                  className="bg-white border border-slate-200 border-l-4 border-l-sky-600 rounded-xl p-5 shadow-2xs"
                >
                  <strong className="block text-[15px] font-bold text-primary mb-1.5">
                    {ins.title}
                  </strong>
                  <p className="text-[13.5px] text-slate-600 leading-relaxed">
                    {ins.text}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <div className="flex justify-end">
            <Button onClick={load} variant="primary">
              🔄 Refresh Analytics Data
            </Button>
          </div>
        </>
      )}
    </PageLayout>
  );
}
