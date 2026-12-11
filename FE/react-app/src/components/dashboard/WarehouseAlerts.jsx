import Card from "../common/Card";
import Badge from "../common/Badge";
import EmptyState from "../common/EmptyState";

const LOW_STOCK_THRESHOLD = 10;

const ALERT_THEME = {
  danger: {
    row: "bg-red-50/90 border-red-200 border-l-4 border-l-danger",
    icon: "bg-red-100 text-red-800",
    title: "text-red-900",
  },
  warning: {
    row: "bg-amber-50/90 border-amber-200 border-l-4 border-l-warning",
    icon: "bg-amber-200 text-amber-900",
    title: "text-amber-900",
  },
  info: {
    row: "bg-sky-50/90 border-sky-200 border-l-4 border-l-info",
    icon: "bg-sky-100 text-sky-900",
    title: "text-sky-900",
  },
  success: {
    row: "bg-emerald-50/90 border-emerald-200 border-l-4 border-l-success",
    icon: "bg-emerald-100 text-emerald-900",
    title: "text-emerald-900",
  },
};

function buildAlerts(products, slots) {
  const alerts = [];

  products.forEach((p) => {
    const qty = Number(p.quantity || 0);
    const name = p.name || "Product";
    const unit = p.unit || "units";

    if (qty <= 0) {
      alerts.push({
        type: "danger",
        icon: "🔴",
        title: `Out of Stock: ${name}`,
        message: "This item has no remaining inventory.",
      });
    } else if (qty <= LOW_STOCK_THRESHOLD) {
      alerts.push({
        type: "warning",
        icon: "⚠️",
        title: `Low Stock: ${name}`,
        message: `Only ${qty} ${unit} remaining in warehouse.`,
      });
    }
  });

  products.forEach((p) => {
    const qty = Number(p.quantity || 0);
    const allocated = Number(p.allocatedQuantity || 0);
    const name = p.name || "Product";
    const unit = p.unit || "units";

    if (qty > 0 && allocated < qty) {
      alerts.push({
        type: "warning",
        icon: "📦",
        title: `Pending Allocation: ${name}`,
        message: `${qty - allocated} ${unit} waiting for warehouse slot assignment.`,
      });
    }
  });

  slots.forEach((s) => {
    const capacity = Number(s.volume || 0);
    const used = Number(s.usedVolume || 0);
    if (capacity > 0 && used >= capacity) {
      alerts.push({
        type: "danger",
        icon: "🚫",
        title: `Slot ${s.id || "Slot"} Full`,
        message: `This slot has reached maximum capacity (${capacity.toLocaleString()} cm³).`,
      });
    }
  });

  return alerts;
}

/**
 * Warehouse alerts feed highlighting stockouts, low stock, pending allocations, and full slots.
 */
export default function WarehouseAlerts({ products, slots }) {
  const alerts = buildAlerts(products, slots);

  return (
    <Card className="mb-7">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-5">
        <div>
          <h2 className="text-lg font-bold text-primary">Warehouse Alerts</h2>
          <p className="text-sm text-slate-600">
            Important notifications about your warehouse.
          </p>
        </div>
        <Badge variant={alerts.length === 0 ? "success" : "warning"} size="sm">
          {alerts.length === 0 ? "All Clear" : `${alerts.length} Active`}
        </Badge>
      </div>

      <div id="alertsList" className="flex flex-col gap-3">
        {alerts.length === 0 ? (
          <EmptyState
            icon="✅"
            title="Everything looks good!"
            description="No warehouse alerts at the moment."
          />
        ) : (
          alerts.map((a, i) => {
            const theme = ALERT_THEME[a.type] || ALERT_THEME.warning;
            return (
              <div
                key={`${a.title}-${i}`}
                className={`flex items-start sm:items-center gap-4 px-4 sm:px-5 py-4 rounded-xl border shadow-2xs transition-all duration-150 hover:translate-x-1 hover:shadow-card-hover ${theme.row}`}
              >
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center text-lg shrink-0 ${theme.icon}`}
                  aria-hidden="true"
                >
                  {a.icon}
                </div>
                <div className="flex-1 min-w-0">
                  <strong className={`block text-[15px] font-bold mb-0.5 ${theme.title}`}>
                    {a.title}
                  </strong>
                  <p className="text-[13.5px] text-slate-600 leading-relaxed">
                    {a.message}
                  </p>
                </div>
              </div>
            );
          })
        )}
      </div>
    </Card>
  );
}
