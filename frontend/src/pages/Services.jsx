import { useCallback, useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
import { fetchServices, saveService, deleteService } from "../features/servicesSlice";
import useDebounce from "../hooks/useDebounce";
import Loader from "../components/Loader";
import ErrorMessage from "../components/ErrorMessage";
import Pagination from "../components/Pagination";
import { money } from "../utils/helpers";

const LIMIT = 5;

export default function Services() {
  const dispatch = useDispatch();
  const { items, total, loading, error } = useSelector((state) => state.services);

  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [saving, setSaving] = useState(false);
  const debouncedSearch = useDebounce(search);

  const load = useCallback(
    () => dispatch(fetchServices({ search: debouncedSearch, sort, page, limit: LIMIT })),
    [dispatch, debouncedSearch, sort, page],
  );

  useEffect(() => {
    load();
  }, [load]);

  const reset = () => { setName(""); setPrice(""); setEditingId(null); };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);

    try {
      await dispatch(saveService({ id: editingId, name, price })).unwrap();
      toast.success(editingId ? "Service updated" : "Service added");
      reset();
      load();
    } catch (message) {
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this service?")) return;

    try {
      await dispatch(deleteService(id)).unwrap();
      toast.success("Service deleted");
      if (items.length === 1 && page > 1) setPage(page - 1);
      else load();
    } catch (message) {
      toast.error(message);
    }
  };

  return (
    <div className="page">
      <title>Services | Fresh Laundry</title>
      <h1>Laundry Services</h1>

      <form className="form" onSubmit={handleSave}>
        <input placeholder="Service name" value={name} onChange={(e) => setName(e.target.value)} required />
        <input type="number" placeholder="Price (Rs.)" min="1" step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} required />

        <button className="primary" disabled={saving}>
          {saving ? "Saving..." : editingId ? "Update service" : "Add service"}
        </button>
        {editingId && <button type="button" onClick={reset}>Cancel</button>}
      </form>

      <div className="filters">
        <input placeholder="Search services..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
        <select value={sort} onChange={(e) => { setSort(e.target.value); setPage(1); }}>
          <option value="newest">Newest first</option>
          <option value="name_asc">Name A-Z</option>
          <option value="price_low">Price: Low to High</option>
          <option value="price_high">Price: High to Low</option>
        </select>
      </div>

      {error && <ErrorMessage message={error} onRetry={load} />}

      {loading ? (
        <Loader text="Loading services..." />
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>ID</th><th>Service</th><th>Price</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {items.map((s) => (
                <tr key={s.id}>
                  <td>{s.id}</td>
                  <td>{s.name}</td>
                  <td>{money(s.price)}</td>
                  <td>
                    <button onClick={() => { setEditingId(s.id); setName(s.name); setPrice(s.price); }}>Edit</button>
                    <button className="danger" onClick={() => handleDelete(s.id)}>Delete</button>
                  </td>
                </tr>
              ))}
              {items.length === 0 && !error && (
                <tr><td colSpan={4} className="empty">No services found</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      <Pagination page={page} total={total} limit={LIMIT} onChange={setPage} />
    </div>
  );
}
