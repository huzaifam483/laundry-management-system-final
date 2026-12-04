import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { fetchOrders } from "../features/ordersSlice";
import useDebounce from "../hooks/useDebounce";
import useFetch from "../hooks/useFetch";
import Loader from "../components/Loader";
import ErrorMessage from "../components/ErrorMessage";
import Pagination from "../components/Pagination";
import StatusBadge from "../components/StatusBadge";
import { money, STATUSES } from "../utils/helpers";

const LIMIT = 5;

export default function MyOrders() {
  const dispatch = useDispatch();
  const { items, total, loading, error } = useSelector((state) => state.orders);
  const stats = useFetch("/dashboard/customer");

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebounce(search);

  const load = () =>
    dispatch(fetchOrders({ search: debouncedSearch, status, sort, page, limit: LIMIT }));

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch, status, sort, page]);

  return (
    <div className="store-content">
      <title>My Orders | Fresh Laundry</title>
      <h1>My Dashboard</h1>

      {stats.data && (
        <div className="dashboard">
          <div className="stat"><h3>Total Orders</h3><h2>{stats.data.orders}</h2></div>
          <div className="stat"><h3>In Progress</h3><h2>{stats.data.active}</h2></div>
          <div className="stat"><h3>Delivered</h3><h2>{stats.data.delivered}</h2></div>
          <div className="stat"><h3>Total Spent</h3><h2>{money(stats.data.spent)}</h2></div>
        </div>
      )}

      <h2>My Orders</h2>

      <div className="filters">
        <input
          placeholder="Search by order # or items"
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
        />
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
        <select value={sort} onChange={(e) => { setSort(e.target.value); setPage(1); }}>
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="total_high">Highest total</option>
          <option value="total_low">Lowest total</option>
        </select>
      </div>

      {loading && <Loader text="Loading your orders..." />}
      {error && <ErrorMessage message={error} onRetry={load} />}

      {!loading && !error && items.length === 0 && (
        <p>
          No orders found. <Link to="/">Place your first order</Link>
        </p>
      )}

      {!loading &&
        items.map((order) => (
          <div className="order-card" key={order.id}>
            <div className="order-card-head">
              <h3>Order #{order.id}</h3>
              <StatusBadge status={order.status} />
            </div>
            <p>{new Date(order.created_at).toLocaleDateString()}</p>
            <p>{order.items.map((i) => `${i.service_name} × ${i.quantity}`).join(", ")}</p>
            <p>
              <strong>{money(order.total)}</strong> · {order.payment_status || "Pending"} ({order.payment_method})
            </p>
            <Link to={`/orders/${order.id}`}>Track this order →</Link>
          </div>
        ))}

      <Pagination page={page} total={total} limit={LIMIT} onChange={setPage} />
    </div>
  );
}
