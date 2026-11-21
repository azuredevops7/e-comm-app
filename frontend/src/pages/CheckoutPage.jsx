import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext.jsx";
import { placeOrder } from "../services/orderService.js";
import { getErrorMessage } from "../services/api.js";

export default function CheckoutPage() {
  const { items, total, clearCart } = useCart();
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await placeOrder(items.map(({ productId, quantity }) => ({ productId, quantity })));
      clearCart();
      navigate("/orders", { state: { message: "Your order was placed successfully." } });
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setSubmitting(false);
    }
  }

  if (!items.length) {
    return <section className="empty-state"><h1>Nothing to check out</h1><Link to="/">Browse products</Link></section>;
  }

  return (
    <section className="checkout-layout">
      <div>
        <p className="eyebrow">Almost there</p>
        <h1>Review your order</h1>
        <p>Your order total will be calculated and checked against current stock by the server.</p>
      </div>
      <form className="form-card checkout-card" onSubmit={handleSubmit}>
        {error && <p className="notice error">{error}</p>}
        <ul className="summary-list">
          {items.map((item) => (
            <li key={item.productId}>
              <span>{item.name} × {item.quantity}</span>
              <strong>${(item.price * item.quantity).toFixed(2)}</strong>
            </li>
          ))}
        </ul>
        <p className="summary-total">Total <strong>${total.toFixed(2)}</strong></p>
        <button disabled={submitting}>{submitting ? "Placing order..." : "Place order"}</button>
      </form>
    </section>
  );
}
