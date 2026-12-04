import { Link, useParams } from "react-router-dom";
import { useSelector } from "react-redux";
import useFetch from "../hooks/useFetch";
import Loader from "../components/Loader";
import ErrorMessage from "../components/ErrorMessage";
import StatusBadge from "../components/StatusBadge";
import { money, STATUSES } from "../utils/helpers";

export default function OrderDetail() {
  const { id } = useParams();
  const user = useSelector((state) => state.auth.user);
  const { data: order, loading, error, reload } = useFetch(`/orders/${id}`);

  const backLink = user.role === "customer" ? "/my-orders" : "/orders";

  if (loading) return <div className="store-content"><Loader text="Loading order..." /></div>;

  if (error) {
    return (
      <div className="store-content">
        <ErrorMessage message={error} onRetry={reload} />
        <Link to={backLink}>← Back to orders</Link>
      </div>
    );
  }

  const currentIndex = STATUSES.indexOf(order.status);
  const reachedAt = Object.fromEntries(order.history.map((h) => [h.status, h.changed_at]));

  return (
    <div className="store-content">
      <title>{`Order #${order.id} | Fresh Laundry`}</title>
      <Link to={backLink}>← Back to orders</Link>

      <div className="order-card-head">
        <h1>Order #{order.id}</h1>
        <StatusBadge status={order.status} />
      </div>

      <p>
        Customer: <strong>{order.customer_name}</strong> · Placed {new Date(order.created_at).toLocaleString()}
      </p>
      {order.delivery_address && (
        <p>Deliver to: {order.delivery_address} ({order.delivery_phone})</p>
      )}

      <h2>Progress</h2>
      <ol className="timeline">
        {STATUSES.map((status, index) => (
          <li key={status} className={index <= currentIndex ? "done" : ""}>
            <span className="dot" />
            <div>
              <strong>{status}</strong>
              {reachedAt[status] && <small>{new Date(reachedAt[status]).toLocaleString()}</small>}
            </div>
          </li>
        ))}
      </ol>

      <h2>Items</h2>
      <table>
        <thead>
          <tr><th>Service</th><th>Qty</th><th>Price</th><th>Subtotal</th></tr>
        </thead>
        <tbody>
          {order.items.map((item, i) => (
            <tr key={i}>
              <td>{item.service_name}</td>
              <td>{item.quantity}</td>
              <td>{money(item.unit_price)}</td>
              <td>{money(item.subtotal)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <h3>
        Total: {money(order.total)} — {order.payment_status} ({order.payment_method})
      </h3>
    </div>
  );
}
