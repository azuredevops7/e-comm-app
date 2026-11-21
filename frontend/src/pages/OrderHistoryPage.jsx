import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { getOrderHistory } from "../services/orderService.js";
import { getErrorMessage } from "../services/api.js";

export default function OrderHistoryPage() {
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState("");
  const location = useLocation();

  useEffect(() => {
    getOrderHistory()
      .then(setOrders)
      .catch((requestError) => setError(getErrorMessage(requestError)));
  }, []);

  return (
    <section>
      <h1>Your orders</h1>
      {location.state?.message && <p className="notice success">{location.state.message}</p>}
      {error && <p className="notice error">{error}</p>}
      {!error && orders.length === 0 && <p className="notice">No orders yet.</p>}
      <div className="order-list">
        {orders.map((order) => (
          <article className="order-card" key={order.id}>
            <div className="order-heading">
              <h2>Order #{order.id}</h2>
              <span className="status-pill">{order.status}</span>
            </div>
            <p className="muted">{new Date(order.createdAt).toLocaleString()}</p>
            <ul className="summary-list">
              {order.items.map((item) => (
                <li key={item.id}>
                  <span>{item.productName} × {item.quantity}</span>
                  <strong>${(item.unitPrice * item.quantity).toFixed(2)}</strong>
                </li>
              ))}
            </ul>
            <p className="summary-total">Order total <strong>${Number(order.totalAmount).toFixed(2)}</strong></p>
          </article>
        ))}
      </div>
    </section>
  );
}
