import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { getProducts, getSlots } from "../services/api";
import { getStoredUser } from "../hooks/useAuth";
import PageLayout from "../components/layout/PageLayout";
import PageHeader from "../components/common/PageHeader";
import Card from "../components/common/Card";
import Loader from "../components/common/Loader";
import AlertBanner from "../components/common/AlertBanner";
import EmptyState from "../components/common/EmptyState";
import StatCard from "../components/dashboard/StatCard";
import InventoryRow from "../components/inventory/InventoryRow";
import WarehouseAlerts from "../components/dashboard/WarehouseAlerts";

export default function Dashboard() {
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [slots, setSlots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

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
      .catch(() => {
        if (cancelled) return;
        setError("Could not load dashboard data. Check that the backend is running.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [navigate]);

  // Computed stats
  const totalQuantity = products.reduce((a, p) => a + Number(p.quantity || 0), 0);
  const totalWeight = products.reduce(
    (a, p) => a + Number(p.quantity || 0) * Number(p.weight || 0),
    0
  );
  const occupiedSlots = slots.filter((s) => Number(s.usedVolume || 0) > 0).length;
  const availableSlots = slots.filter(
    (s) => Number(s.usedVolume || 0) < Number(s.volume || 0)
  ).length;
  const allocatedProducts = products.filter(
    (p) => String(p.allocationStatus || "").toLowerCase() === "allocated"
  );
  const totalCapacity = slots.reduce((a, s) => a + Number(s.volume || 0), 0);
  const usedCapacity = slots.reduce((a, s) => a + Number(s.usedVolume || 0), 0);
  const usedPct =
    totalCapacity > 0
      ? Math.min(100, Math.max(0, (usedCapacity / totalCapacity) * 100))
      : 0;
  const freePct = 100 - usedPct;

  return (
    <PageLayout active="dashboard">
      <PageHeader
        label="SYSTEM OVERVIEW"
        title="Warehouse Dashboard"
        description="Monitor your products, inventory capacity, and warehouse space in real time."
      />

      <AlertBanner msg={error} type="error" onClose={() => setError("")} />

      {loading ? (
        <Loader label="Loading dashboard data..." />
      ) : (
        <>
          {/* Stats Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 mb-7">
            <StatCard label="Total Products" value={products.length} />
            <StatCard label="Total Quantity" value={totalQuantity} />
            <StatCard label="Total Weight" value={`${totalWeight.toFixed(2)} kg`} />
            <StatCard label="Occupied Slots" value={occupiedSlots} />
            <StatCard label="Available Slots" value={availableSlots} />
            <StatCard label="Inventory Entries" value={allocatedProducts.length} />
          </div>

          {/* Space Analysis */}
          <Card className="mb-7">
            <div className="mb-5">
              <h2 className="text-lg font-bold text-primary">
                Warehouse Space Analysis
              </h2>
              <p className="text-sm text-slate-600">
                Current warehouse utilization
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
              <div className="bg-bg-body border border-slate-200 rounded-xl px-5 py-4 flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-600">
                  Used Space
                </span>
                <strong
                  id="usedSpace"
                  className="text-xl font-extrabold text-amber-700 tabular-nums"
                >
                  {usedPct.toFixed(1)}%
                </strong>
              </div>
              <div className="bg-bg-body border border-slate-200 rounded-xl px-5 py-4 flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-600">
                  Available Space
                </span>
                <strong
                  id="freeSpace"
                  className="text-xl font-extrabold text-emerald-700 tabular-nums"
                >
                  {freePct.toFixed(1)}%
                </strong>
              </div>
            </div>

            <div className="w-full h-3.5 bg-slate-200 rounded-full overflow-hidden p-0.5">
              <div
                className="h-full bg-linear-to-r from-accent to-accent-hover rounded-full transition-all duration-500 ease-out"
                style={{ width: `${usedPct}%` }}
              />
            </div>
          </Card>

          {/* Warehouse Alerts */}
          <WarehouseAlerts products={products} slots={slots} />

          {/* Inventory Summary */}
          <Card>
            <div className="mb-5">
              <h2 className="text-lg font-bold text-primary">
                Inventory Summary
              </h2>
              <p className="text-sm text-slate-600">
                Products currently stored in the warehouse.
              </p>
            </div>
            {allocatedProducts.length === 0 ? (
              <EmptyState
                icon="📦"
                title="No allocated inventory available yet"
                description="Add products and run smart allocation on the Warehouse page to see stored items here."
                action={
                  <Link
                    to="/warehouse"
                    className="text-sm font-bold text-accent-text hover:underline"
                  >
                    Go to Warehouse →
                  </Link>
                }
              />
            ) : (
              <div>
                {allocatedProducts.map((p) => (
                  <InventoryRow key={p.id} product={p} slots={slots} />
                ))}
              </div>
            )}
          </Card>
        </>
      )}
    </PageLayout>
  );
}
