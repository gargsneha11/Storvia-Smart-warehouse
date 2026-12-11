/**
 * Single inventory summary row displaying product details and assigned slots.
 */
export default function InventoryRow({ product, slots }) {
  const productSlots = slots.filter(
    (s) => String(s.productId) === String(product.id)
  );
  const slotText = productSlots.length
    ? productSlots
        .map(
          (s) =>
            `${s.id || "Slot"} (${Number(s.productQuantity || 0)} ${product.unit || ""})`
        )
        .join(", ")
    : "Not assigned";

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[2fr_1.2fr_1fr_1fr_1.5fr] items-center gap-2 sm:gap-3 px-4.5 py-3.5 bg-white border border-slate-200 rounded-xl mb-2.5 last:mb-0 text-sm text-slate-600 transition-all duration-150 hover:bg-slate-50 hover:border-slate-300 hover:translate-x-0.5">
      <div className="font-bold text-primary truncate">
        {product.name || "Unnamed product"}
      </div>
      <div>
        <span className="text-slate-400 lg:hidden">Category: </span>
        <span className="hidden lg:inline">Category: </span>
        {product.category || "—"}
      </div>
      <div className="tabular-nums">
        Quantity: {Number(product.quantity || 0)} {product.unit || ""}
      </div>
      <div className="tabular-nums">
        Weight: {Number(product.weight || 0)} kg/unit
      </div>
      <div className="truncate" title={slotText}>
        Slot: <span className="font-semibold text-primary">{slotText}</span>
      </div>
    </div>
  );
}
