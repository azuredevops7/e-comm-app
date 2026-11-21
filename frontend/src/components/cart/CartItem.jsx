export default function CartItem({ item, onQuantityChange, onRemove }) {
  return (
    <article className="cart-item">
      <div>
        <h2>{item.name}</h2>
        <p className="muted">${Number(item.price).toFixed(2)} each</p>
      </div>
      <label className="quantity-control">
        Quantity
        <input
          type="number"
          min="1"
          max={item.stockQuantity}
          value={item.quantity}
          onChange={(event) => onQuantityChange(item.productId, event.target.value)}
        />
      </label>
      <strong>${(item.price * item.quantity).toFixed(2)}</strong>
      <button className="button-secondary" onClick={() => onRemove(item.productId)}>
        Remove
      </button>
    </article>
  );
}
