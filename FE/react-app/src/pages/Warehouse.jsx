import { useState, useEffect, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  getProducts,
  getSlots,
  updateSlot,
  updateProduct,
} from "../services/api";
import { getStoredUser } from "../hooks/useAuth";
import PageLayout from "../components/layout/PageLayout";
import PageHeader from "../components/common/PageHeader";
import Badge from "../components/common/Badge";
import Button from "../components/common/Button";
import Loader from "../components/common/Loader";
import Modal from "../components/common/Modal";
import EmptyState from "../components/common/EmptyState";

const EPSILON = 1e-8;

function getProductDims(p) {
  return [Number(p.length), Number(p.breadth), Number(p.height)];
}
function getSlotDims(s) {
  return [Number(s.length), Number(s.breadth), Number(s.height)];
}
function fitsInSlot(p, s) {
  const pd = getProductDims(p).sort((a, b) => a - b);
  const sd = getSlotDims(s).sort((a, b) => a - b);
  if (
    pd.some((v) => !Number.isFinite(v) || v <= 0) ||
    sd.some((v) => !Number.isFinite(v) || v <= 0)
  )
    return false;
  return pd.every((d, i) => d <= sd[i] + EPSILON);
}
function unitVolume(p) {
  const [l, b, h] = getProductDims(p);
  if (
    Number.isFinite(l) &&
    Number.isFinite(b) &&
    Number.isFinite(h) &&
    l > 0 &&
    b > 0 &&
    h > 0
  )
    return l * b * h;
  const v = Number(p.volume);
  return Number.isFinite(v) && v > 0 ? v : 0;
}
function availVol(s) {
  return Math.max(0, Number(s.volume || 0) - Number(s.usedVolume || 0));
}
function slotProductId(s) {
  return s.productId == null || s.productId === ""
    ? null
    : String(s.productId);
}
function canAccept(p, s) {
  const existing = slotProductId(s);
  if (existing !== null && existing !== String(p.id)) return false;
  if (!fitsInSlot(p, s)) return false;
  const uv = unitVolume(p);
  const sv = Number(s.volume);
  const used = Number(s.usedVolume || 0);
  return (
    uv > 0 &&
    Number.isFinite(sv) &&
    Number.isFinite(used) &&
    sv - used >= uv - EPSILON
  );
}
function fmtNum(v) {
  return Number(v || 0).toLocaleString();
}

function getSlotStatusInfo(s) {
  const cap = Number(s.volume || 0);
  const used = Number(s.usedVolume || 0);
  const pct = cap > 0 ? Math.min(100, (used / cap) * 100) : 0;

  if (cap > 0 && used >= cap - EPSILON) {
    return {
      status: "Full",
      cap,
      used,
      pct,
      badgeVariant: "danger",
      cardCls:
        "border-red-300 bg-red-50/40 hover:border-danger hover:bg-red-50/70",
      barCls: "bg-danger",
    };
  }
  if (used > 0) {
    return {
      status: "Partially Filled",
      cap,
      used,
      pct,
      badgeVariant: "warning",
      cardCls:
        "border-amber-300 bg-amber-50/35 hover:border-accent hover:bg-amber-50/70",
      barCls: "bg-linear-to-r from-accent to-accent-hover",
    };
  }
  return {
    status: "Available",
    cap,
    used,
    pct,
    badgeVariant: "success",
    cardCls:
      "border-slate-200 bg-white hover:border-accent hover:bg-amber-50/30",
    barCls: "bg-success",
  };
}

export default function Warehouse() {
  const navigate = useNavigate();
  const [slots, setSlots] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [allocating, setAllocating] = useState(false);
  const [allocMsg, setAllocMsg] = useState("");
  const [allocResult, setAllocResult] = useState("");
  const [allocError, setAllocError] = useState(false);
  const [modal, setModal] = useState(null);

  const fetchWarehouse = useCallback(async () => {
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
      setProducts(Array.isArray(pr.data?.data) ? pr.data.data : []);
      setSlots(Array.isArray(sr.data?.data) ? sr.data.data : []);
    } catch {
      setAllocMsg("Could not load warehouse data.");
      setAllocError(true);
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  const load = useCallback(async () => {
    setLoading(true);
    await fetchWarehouse();
  }, [fetchWarehouse]);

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
      })
      .catch(() => {
        if (cancelled) return;
        setAllocMsg("Could not load warehouse data.");
        setAllocError(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [navigate]);

  async function allocate() {
    const user = getStoredUser();
    if (!user) {
      navigate("/login");
      return;
    }

    setAllocating(true);
    setAllocResult("");
    setAllocMsg("Checking products and available slots...");
    setAllocError(false);

    try {
      const [pr, sr] = await Promise.all([
        getProducts(user.email),
        getSlots(user.email),
      ]);

      const freshS = Array.isArray(sr.data?.data)
        ? sr.data.data.map((s) => ({ ...s }))
        : [];
      const freshP = Array.isArray(pr.data?.data)
        ? pr.data.data.map((p) => ({ ...p }))
        : [];

      const changedSlots = new Set();
      const changedProducts = new Set();

      const pending = [...freshP]
        .filter((p) => Number(p.allocatedQuantity || 0) < Number(p.quantity))
        .sort((a, b) => {
          const diff = unitVolume(b) - unitVolume(a);
          return Math.abs(diff) > EPSILON
            ? diff
            : String(a.id).localeCompare(String(b.id));
        });

      const orderedSlots = [...freshS].sort((a, b) => {
        const diff = Number(a.volume) - Number(b.volume);
        return Math.abs(diff) > EPSILON
          ? diff
          : String(a.id).localeCompare(String(b.id));
      });

      let newUnits = 0;

      for (const p of pending) {
        const total = Number(p.quantity);
        const uv = unitVolume(p);
        let remaining = total - Number(p.allocatedQuantity || 0);

        if (uv <= 0) {
          p.allocationStatus =
            Number(p.allocatedQuantity || 0) > 0
              ? "Partially Allocated"
              : "Pending";
          p.allocationMessage =
            "Cannot allocate: valid unit dimensions or volume are required.";
          changedProducts.add(p);
          continue;
        }

        for (const s of orderedSlots) {
          if (remaining <= 0) break;
          if (!canAccept(p, s)) continue;
          const av = availVol(s);
          const qty = Math.min(remaining, Math.floor((av + EPSILON) / uv));
          if (qty <= 0) continue;
          const vol = qty * uv;
          s.productId = String(p.id);
          s.productName = p.name;
          s.productQuantity = Number(s.productQuantity || 0) + qty;
          s.usedVolume = Number(s.usedVolume || 0) + vol;
          if (
            s.usedVolume > Number(s.volume) &&
            s.usedVolume <= Number(s.volume) + EPSILON
          )
            s.usedVolume = Number(s.volume);
          p.allocatedQuantity = Number(p.allocatedQuantity || 0) + qty;
          p.allocatedVolume = Number(p.allocatedVolume || 0) + vol;
          remaining -= qty;
          newUnits += qty;
          changedSlots.add(s);
          changedProducts.add(p);
        }

        if (Number(p.allocatedQuantity || 0) >= total) {
          p.allocatedQuantity = total;
          p.allocationStatus = "Allocated";
          p.allocationMessage = "All requested units have been allocated.";
        } else if (Number(p.allocatedQuantity || 0) > 0) {
          p.allocationStatus = "Partially Allocated";
          p.allocationMessage = `${p.allocatedQuantity} of ${total} units allocated; ${total - p.allocatedQuantity} remain unallocated.`;
        } else {
          p.allocationStatus = "Pending";
          p.allocationMessage = "No suitable available slot found.";
        }
        changedProducts.add(p);
      }

      setAllocMsg("Saving allocation changes...");
      for (const s of changedSlots) {
        await updateSlot(s.id, {
          userEmail: user.email,
          usedVolume: Number(s.usedVolume || 0),
          productId: s.productId || null,
          productName: s.productName || null,
          productQuantity: Number(s.productQuantity || 0),
        });
      }
      for (const p of changedProducts) {
        await updateProduct(p.id, {
          userEmail: user.email,
          allocatedQuantity: Number(p.allocatedQuantity || 0),
          allocatedVolume: Number(p.allocatedVolume || 0),
          allocationStatus: p.allocationStatus,
          allocationMessage: p.allocationMessage,
        });
      }

      await load();

      const fullyAlloc = freshP.filter(
        (p) =>
          Number(p.quantity) > 0 &&
          Number(p.allocatedQuantity || 0) >= Number(p.quantity)
      ).length;
      const partial = freshP.filter(
        (p) =>
          Number(p.allocatedQuantity || 0) > 0 &&
          Number(p.allocatedQuantity || 0) < Number(p.quantity)
      ).length;
      const pend = freshP.filter(
        (p) =>
          Number(p.allocatedQuantity || 0) === 0 && Number(p.quantity) > 0
      ).length;
      setAllocResult(
        `Newly allocated units: ${newUnits}. Fully allocated: ${fullyAlloc}. Partially allocated: ${partial}. Pending: ${pend}.`
      );
      setAllocMsg("Allocation completed and saved.");
      setAllocError(false);
    } catch (err) {
      setAllocMsg(`Allocation failed: ${err.message}`);
      setAllocError(true);
      await load();
    } finally {
      setAllocating(false);
    }
  }

  const sizes = ["Large", "Medium", "Small"];
  const pendingProductsCount = products.filter(
    (p) => Number(p.allocatedQuantity || 0) < Number(p.quantity || 0)
  ).length;

  const modalInfo = modal ? getSlotStatusInfo(modal) : null;

  return (
    <PageLayout active="warehouse">
      <PageHeader
        label="WAREHOUSE"
        title="Warehouse Slot View"
        description="View all warehouse slots and allocate products using the Best Fit Decreasing algorithm."
      />

      {/* Allocation Action Card */}
      <div className="bg-linear-to-br from-primary to-primary-light border border-white/10 border-l-4 border-l-accent rounded-2xl p-4 sm:px-6 sm:py-5 mb-6 shadow-md flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3.5">
          <div
            className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/35 text-accent flex items-center justify-center text-lg shrink-0"
            aria-hidden="true"
          >
            🤖
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <span className="inline-block text-amber-300 bg-amber-500/15 border border-amber-500/30 text-[10px] font-extrabold tracking-wider px-2 py-0.5 rounded-md uppercase">
                AUTO ALLOCATION
              </span>
              {!loading && (
                <span className="text-[11px] font-semibold text-slate-300">
                  {pendingProductsCount} SKU(s) awaiting space
                </span>
              )}
            </div>
            <h2 className="text-[15.5px] font-extrabold text-white tracking-tight">
              Allocate Pending Products
            </h2>
            <p className="text-[13px] text-slate-300 leading-snug max-w-xl">
              Automatically assign unallocated products to the best-fit available
              slots.
            </p>
          </div>
        </div>

        <Button
          onClick={allocate}
          loading={allocating}
          disabled={loading}
          className="group md:shrink-0 w-full md:w-auto"
        >
          <span>{allocating ? "Allocating..." : "🚀 Allocate Products"}</span>
          <span className="transition-transform duration-150 group-hover:translate-x-1">
            →
          </span>
        </Button>
      </div>

      {/* Allocation Result Banner */}
      {allocMsg && (
        <div
          role="status"
          className={`mb-6 rounded-xl border p-4 sm:p-5 text-sm ${
            allocError
              ? "bg-amber-50 border-amber-200 border-l-4 border-l-warning text-amber-950"
              : "bg-emerald-50 border-emerald-200 border-l-4 border-l-success text-emerald-950"
          }`}
        >
          <strong className="block text-base font-bold">{allocMsg}</strong>
          {allocResult && <p className="mt-1.5 text-[13px]">{allocResult}</p>}
        </div>
      )}

      {/* Status Legend */}
      {!loading && slots.length > 0 && (
        <div className="flex flex-wrap items-center gap-3 mb-6 text-xs text-slate-600">
          <span className="font-bold uppercase tracking-wider text-slate-400">
            Slot States:
          </span>
          <Badge variant="success" size="xs">
            Available
          </Badge>
          <Badge variant="warning" size="xs">
            Partially Filled
          </Badge>
          <Badge variant="danger" size="xs">
            Full
          </Badge>
        </div>
      )}

      {loading ? (
        <Loader label="Loading warehouse data..." />
      ) : (
        sizes.map((size) => {
          const sizeSlots = slots.filter((s) => s.size === size);
          return (
            <section key={size} className="mb-9 last:mb-0">
              <div className="mb-3.5">
                <Badge variant="amber" size="xs" rounded="md" className="mb-1.5">
                  {size.toUpperCase()} SLOTS
                </Badge>
                <h2 className="text-lg font-bold text-primary flex items-center gap-2">
                  <span>{size} Slots</span>
                  <span className="text-sm font-medium text-slate-400">
                    ({sizeSlots.length})
                  </span>
                </h2>
              </div>

              {sizeSlots.length === 0 ? (
                <EmptyState
                  title={`No ${size.toLowerCase()} slots available`}
                  description={`Create ${size.toLowerCase()} warehouse slots to begin allocating inventory.`}
                  action={
                    <Link
                      to="/add-slots"
                      className="text-sm font-bold text-accent-text hover:underline"
                    >
                      Add slots →
                    </Link>
                  }
                />
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
                  {sizeSlots.map((s) => {
                    const info = getSlotStatusInfo(s);
                    return (
                      <button
                        type="button"
                        key={s.id}
                        onClick={() => setModal(s)}
                        className={`min-h-[160px] rounded-xl border-[1.5px] px-3 py-3.5 flex flex-col items-center text-center cursor-pointer transition-all duration-200 shadow-2xs hover:-translate-y-0.5 hover:shadow-md ${info.cardCls}`}
                      >
                        <div className="text-[17px] font-extrabold text-primary tracking-tight">
                          {s.id}
                        </div>
                        <div className="mt-0.5 text-[10.5px] font-semibold uppercase tracking-wide text-slate-400">
                          {s.size} Slot
                        </div>

                        <div className="mt-2">
                          <Badge variant={info.badgeVariant} size="xs">
                            {info.status}
                          </Badge>
                        </div>

                        <div className="mt-2 text-[10.5px] font-medium text-slate-500 tabular-nums">
                          {fmtNum(s.length)} × {fmtNum(s.breadth)} ×{" "}
                          {fmtNum(s.height)} cm
                        </div>

                        <div
                          className={`mt-2.5 w-full truncate text-xs ${
                            s.productName
                              ? "font-bold text-primary"
                              : "font-medium italic text-slate-400"
                          }`}
                          title={s.productName || "Empty"}
                        >
                          {s.productName || "Empty"}
                        </div>

                        {s.productQuantity > 0 && (
                          <div className="mt-0.5 text-[11px] font-semibold text-slate-600 tabular-nums">
                            {s.productQuantity} units
                          </div>
                        )}

                        <div className="mt-auto pt-2.5 w-full">
                          <div className="text-[9.5px] text-slate-400 tabular-nums mb-1.5">
                            {fmtNum(info.used)} / {fmtNum(info.cap)} cm³
                          </div>
                          <div className="w-[88%] mx-auto h-1.5 bg-slate-200 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-300 ${info.barCls}`}
                              style={{ width: `${info.pct}%` }}
                            />
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </section>
          );
        })
      )}

      {/* Slot Detail Modal */}
      <Modal
        isOpen={Boolean(modal)}
        onClose={() => setModal(null)}
        title={modal ? `Slot ${modal.id}` : ""}
        subtitle={modal ? `${modal.size} Warehouse Storage Slot` : ""}
      >
        {modal && modalInfo && (
          <>
            <div className="border-t border-slate-200 divide-y divide-slate-200">
              {[
                ["Slot ID", modal.id],
                ["Size", modal.size],
                ["Status", modalInfo.status],
                ["Product", modal.productName || "None"],
                ["Quantity", modal.productQuantity || 0],
                ["Capacity", `${fmtNum(modal.volume)} cm³`],
                ["Used", `${fmtNum(modal.usedVolume || 0)} cm³`],
                [
                  "Available",
                  `${fmtNum(Math.max(modalInfo.cap - modalInfo.used, 0))} cm³`,
                ],
              ].map(([label, val]) => (
                <div
                  key={label}
                  className="flex items-center justify-between gap-4 py-3 text-[13.5px]"
                >
                  <span className="text-slate-500">{label}</span>
                  {label === "Status" ? (
                    <Badge variant={modalInfo.badgeVariant} size="sm">
                      {val}
                    </Badge>
                  ) : (
                    <strong className="font-bold text-primary text-right break-words max-w-[240px] tabular-nums">
                      {val}
                    </strong>
                  )}
                </div>
              ))}
            </div>

            <div className="mt-5">
              <div className="flex items-center justify-between mb-1.5 text-xs font-semibold text-slate-600">
                <span>Space Used</span>
                <strong className="text-primary tabular-nums">
                  {modalInfo.pct.toFixed(1)}%
                </strong>
              </div>
              <div className="w-full h-3.5 bg-slate-200 rounded-full overflow-hidden p-0.5">
                <div
                  className="h-full bg-linear-to-r from-accent to-accent-hover rounded-full transition-all duration-500"
                  style={{ width: `${modalInfo.pct}%` }}
                />
              </div>
            </div>
          </>
        )}
      </Modal>
    </PageLayout>
  );
}
