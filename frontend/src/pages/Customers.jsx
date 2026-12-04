import { useCallback, useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
import { fetchCustomers, saveCustomer, deleteCustomer } from "../features/customersSlice";
import useDebounce from "../hooks/useDebounce";
import Loader from "../components/Loader";
import ErrorMessage from "../components/ErrorMessage";
import Pagination from "../components/Pagination";

const LIMIT = 5;
const EMPTY = { name: "", phone: "", address: "" };

export default function Customers() {
  const dispatch = useDispatch();
  const { items, total, loading, error } = useSelector((state) => state.customers);
  const user = useSelector((state) => state.auth.user);

  const [form, setForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [saving, setSaving] = useState(false);
  const debouncedSearch = useDebounce(search);

  const load = useCallback(
    () => dispatch(fetchCustomers({ search: debouncedSearch, sort, page, limit: LIMIT })),
    [dispatch, debouncedSearch, sort, page],
  );

  useEffect(() => {
    load();
  }, [load]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);

    try {
      await dispatch(saveCustomer({ id: editingId, ...form })).unwrap();
      toast.success(editingId ? "Customer updated" : "Customer added");
      setForm(EMPTY);
      setEditingId(null);
      load();
    } catch (message) {
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (customer) => {
    setEditingId(customer.id);
    setForm({ name: customer.name, phone: customer.phone || "", address: customer.address || "" });
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this customer?")) return;

    try {
      await dispatch(deleteCustomer(id)).unwrap();
      toast.success("Customer deleted");
      if (items.length === 1 && page > 1) setPage(page - 1);
      else load();
    } catch (message) {
      toast.error(message);
    }
  };

  const change = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  return (
    <div className="page">
      <title>Customers | Fresh Laundry</title>
      <h1>Customers</h1>

      <form onSubmit={handleSave} className="form">
        <input placeholder="Customer name" value={form.name} onChange={change("name")} required />
        <input placeholder="Phone (03XXXXXXXXX)" value={form.phone} onChange={change("phone")} />
        <input placeholder="Address" value={form.address} onChange={change("address")} />

        <button className="primary" disabled={saving}>
          {saving ? "Saving..." : editingId ? "Update customer" : "Add customer"}
        </button>

        {editingId && (
          <button type="button" onClick={() => { setEditingId(null); setForm(EMPTY); }}>
            Cancel
          </button>
        )}
      </form>

      <div className="filters">
        <input
          placeholder="Search by name or phone..."
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
        />
        <select value={sort} onChange={(e) => { setSort(e.target.value); setPage(1); }}>
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="name_asc">Name A-Z</option>
          <option value="name_desc">Name Z-A</option>
        </select>
      </div>

      {error && <ErrorMessage message={error} onRetry={load} />}

      {loading ? (
        <Loader text="Loading customers..." />
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>ID</th><th>Name</th><th>Phone</th><th>Address</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {items.map((c) => (
                <tr key={c.id}>
                  <td>{c.id}</td>
                  <td>{c.name}</td>
                  <td>{c.phone}</td>
                  <td>{c.address}</td>
                  <td>
                    <button onClick={() => handleEdit(c)}>Edit</button>
                    {user.role === "admin" && (
                      <button className="danger" onClick={() => handleDelete(c.id)}>Delete</button>
                    )}
                  </td>
                </tr>
              ))}
              {items.length === 0 && !error && (
                <tr><td colSpan={5} className="empty">No customers found</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      <Pagination page={page} total={total} limit={LIMIT} onChange={setPage} />
    </div>
  );
}
