import { useCallback, useEffect, useOptimistic, useState, useTransition } from "react";
import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
import {
  fetchOrders, createOrder, updateOrderStatus, updatePaymentStatus, deleteOrder,
} from "../features/ordersSlice";
import { fetchCustomers } from "../features/customersSlice";
import { fetchServices } from "../features/servicesSlice";
import useDebounce from "../hooks/useDebounce";
import Loader from "../components/Loader";
import ErrorMessage from "../components/ErrorMessage";
import Pagination from "../components/Pagination";
import { money, STATUSES } from "../utils/helpers";

const LIMIT = 5;

// One table row. React 19 useOptimistic shows the new status instantly,
// and automatically goes back to the old one if the server rejects it.
function OrderRow({ order, role, onDelete }) {
  const dispatch = useDispatch();
  const [optimisticStatus, setOptimisticStatus] = useOptimistic(order.status);
  const [, startTransition] = useTransition();

  const changeStatus = (status) => {
    startTransition(async () => {
      setOptimisticStatus(status);
      try {
        await dispatch(updateOrderStatus({ id: order.id, status })).unwrap();
        toast.success(`Order #${order.id} is now ${status}`);
      } catch (message) {
        toast.error(message);
      }
    });
  };

  const changePayment = async (payment_status) => {
    try {
      await dispatch(updatePaymentStatus({ id: order.id, payment_status })).unwrap();
      toast.success("Payment updated");
    } catch (message) {
      toast.error(message);
    }
  };

  return (
    <tr>
      <td><Link to={`/orders/${order.id}`}>#{order.id}</Link></td>
      <td>{order.customer_name}</td>
      <td>{order.items.map((i) => `${i.service_name} × ${i.quantity}`).join(", ")}</td>
      <td>{money(order.total)}</td>
      <td>
        <select value={optimisticStatus} onChange={(e) => changeStatus(e.target.value)}>
          {STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
      </td>
      <td>
        {role === "admin" ? (
          <select value={order.payment_status || "Pending"} onChange={(e) => changePayment(e.target.value)}>
            <option>Pending</option>
            <option>Paid</option>
          </select>
        ) : (
          order.payment_status || "Pending"
        )}
      </td>
      <td>
        <Link to={`/orders/${order.id}`}>View</Link>
        {role === "admin" && (
          <button className="danger" onClick={() => onDelete(order.id)}>Delete</button>
        )}
      </td>
    </tr>
  );
}

export default function Orders() {
  const dispatch = useDispatch();
  const { items, total, loading, error } = useSelector((state) => state.orders);
  const customers = useSelector((state) => state.customers.items);
  const services = useSelector((state) => state.services.items);
  const user = useSelector((state) => state.auth.user);

  const [form, setForm] = useState({ customer_id: "", service_id: "", clothes: "", quantity: 1 });
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [creating, setCreating] = useState(false);
  const debouncedSearch = useDebounce(search);

  const load = useCallback(
    () => dispatch(fetchOrders({ search: debouncedSearch, status, sort, page, limit: LIMIT })),
    [dispatch, debouncedSearch, status, sort, page],
  );

  useEffect(() => {
    load();
  }, [load]);

  // Dropdown data for the "new order" form
  useEffect(() => {
    dispatch(fetchCustomers({ limit: 100, sort: "name_asc" }));
    dispatch(fetchServices({ limit: 100, sort: "name_asc" }));
  }, [dispatch]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setCreating(true);

    try {
      await dispatch(createOrder({ ...form, quantity: Number(form.quantity) })).unwrap();
      toast.success("Order created");
      setForm({ ...form, clothes: "", quantity: 1 });
      setPage(1);
      load();
    } catch (message) {
      toast.error(message);
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm(`Delete order #${id}?`)) return;

    try {
      await dispatch(deleteOrder(id)).unwrap();
      toast.success("Order deleted");
      if (items.length === 1 && page > 1) setPage(page - 1);
      else load();
    } catch (message) {
      toast.error(message);
    }
  };

  const change = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  return (
    <div className="page">
      <title>Orders | Fresh Laundry</title>
      <h1>Order Management</h1>

      <form className="form" onSubmit={handleCreate}>
        <select value={form.customer_id} onChange={change("customer_id")} required>
          <option value="">Select customer</option>
          {customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>

        <select value={form.service_id} onChange={change("service_id")} required>
          <option value="">Select service</option>
          {services.map((s) => <option key={s.id} value={s.id}>{s.name} - {money(s.price)}</option>)}
        </select>

        <input placeholder="Clothes description" value={form.clothes} onChange={change("clothes")} required />
        <input type="number" min="1" max="100" value={form.quantity} onChange={change("quantity")} required />

        <button className="primary" disabled={creating}>
          {creating ? "Creating..." : "Create order"}
        </button>
      </form>

      <div className="filters">
        <input
          placeholder="Search customer, clothes or order #"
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

      {error && <ErrorMessage message={error} onRetry={load} />}

      {loading ? (
        <Loader text="Loading orders..." />
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Order</th><th>Customer</th><th>Items</th><th>Total</th>
                <th>Status</th><th>Payment</th><th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((order) => (
                <OrderRow key={order.id} order={order} role={user.role} onDelete={handleDelete} />
              ))}
              {items.length === 0 && !error && (
                <tr><td colSpan={7} className="empty">No orders found</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      <Pagination page={page} total={total} limit={LIMIT} onChange={setPage} />
    </div>
  );
}
