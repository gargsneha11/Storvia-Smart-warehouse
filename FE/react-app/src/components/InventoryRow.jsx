export default function InventoryRow({ product, slots }) {
  const productSlots = slots.filter(s => String(s.productId) === String(product.id));
  const slotText = productSlots.length
    ? productSlots.map(s => `${s.id || "Slot"} (${Number(s.productQuantity || 0)} ${product.unit || ""})`).join(", ")
    : "Not assigned";

  return (
    <div className="inventory-row">
      <div><strong>{product.name || "Unnamed product"}</strong></div>
      <div>Category: {product.category || "—"}</div>
      <div>Quantity: {Number(product.quantity || 0)} {product.unit || ""}</div>
      <div>Weight: {Number(product.weight || 0)} kg/unit</div>
      <div>Slot: {slotText}</div>
    </div>
  );
}
