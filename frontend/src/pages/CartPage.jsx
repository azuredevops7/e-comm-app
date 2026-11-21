import { Link } from "react-router-dom";
import CartItem from "../components/cart/CartItem.jsx";
import { useCart } from "../context/CartContext.jsx";

export default function CartPage() {
  const { items, total, updateQuantity, removeItem } = useCart();

  if (!items.length) {
    return (
      <section className="empty-state">
        <h1>Your cart is empty</h1>
        <p>Find something useful in the shop to get started.</p>
        <Link className="button-link" to="/">Browse products</Link>
      </section>
    );
  }

  return (
    <section>
      <h1>Your cart</h1>
      <div className="cart-list">
        {items.map((item) => (
          <CartItem
            key={item.productId}
            item={item}
            onQuantityChange={updateQuantity}
            onRemove={removeItem}
          />
        ))}
      </div>
      <div className="cart-summary">
        <p>Total <strong>${total.toFixed(2)}</strong></p>
        <Link className="button-link" to="/checkout">Continue to checkout</Link>
      </div>
    </section>
  );
}
