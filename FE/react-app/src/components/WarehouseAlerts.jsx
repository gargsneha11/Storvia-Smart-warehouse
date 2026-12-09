const LOW_STOCK_THRESHOLD = 10;

function buildAlerts(products, slots) {
  const alerts = [];

  products.forEach(p => {
    const qty = Number(p.quantity || 0);
    const name = p.name || "Product";
    const unit = p.unit || "units";

    if (qty <= 0) {
      alerts.push({ type: "danger", icon: "🔴", title: `Out of Stock: ${name}`, message: "This item has no remaining inventory." });
    } else if (qty <= LOW_STOCK_THRESHOLD) {
      alerts.push({ type: "warning", icon: "⚠️", title: `Low Stock: ${name}`, message: `Only ${qty} ${unit} remaining in warehouse.` });
    }
  });

  products.forEach(p => {
    const qty = Number(p.quantity || 0);
    const allocated = Number(p.allocatedQuantity || 0);
    const name = p.name || "Product";
    const unit = p.unit || "units";

    if (qty > 0 && allocated < qty) {
      alerts.push({ type: "warning", icon: "📦", title: `Pending Allocation: ${name}`, message: `${qty - allocated} ${unit} waiting for warehouse slot assignment.` });
    }
  });

  slots.forEach(s => {
    const capacity = Number(s.volume || 0);
    const used = Number(s.usedVolume || 0);
    if (capacity > 0 && used >= capacity) {
      alerts.push({ type: "danger", icon: "🚫", title: `Slot ${s.id || "Slot"} Full`, message: `This slot has reached maximum capacity (${capacity} cm³).` });
    }
  });

  return alerts;
}

export default function WarehouseAlerts({ products, slots }) {
  const alerts = buildAlerts(products, slots);

  return (
    <div className="alerts-card">
      <div className="section-heading">
        <h2>Warehouse Alerts</h2>
        <p>Important notifications about your warehouse.</p>
      </div>
      <div id="alertsList">
        {alerts.length === 0 ? (
          <div className="no-alerts">
            <strong>✅ Everything looks good!</strong>
            <p>No warehouse alerts at the moment.</p>
          </div>
        ) : (
          alerts.map((a, i) => (
            <div key={i} className={`warehouse-alert alert-${a.type}`}>
              <div className="alert-icon">{a.icon}</div>
              <div className="alert-content">
                <strong>{a.title}</strong>
                <p>{a.message}</p>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
