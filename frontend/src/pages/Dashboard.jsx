import useFetch from "../hooks/useFetch";
import Loader from "../components/Loader";
import ErrorMessage from "../components/ErrorMessage";
import { money } from "../utils/helpers";
import { useMemo } from "react";

export default function Dashboard() {
  const { data, loading, error, reload } = useFetch("/dashboard");

  // Tallest bar = 100% height
  const maxRevenue = useMemo(
    () => Math.max(1, ...(data?.revenueByDay.map((d) => d.revenue) ?? [0])),
    [data],
  );
  const maxStatus = useMemo(
    () => Math.max(1, ...(data?.byStatus.map((s) => s.count) ?? [0])),
    [data],
  );

  if (loading) return <div className="page"><Loader text="Loading dashboard..." /></div>;
  if (error) return <div className="page"><ErrorMessage message={error} onRetry={reload} /></div>;

  return (
    <div className="page">
      <title>Dashboard | Fresh Laundry</title>
      <h1>Dashboard</h1>

      <div className="dashboard">
        <div className="stat"><h3>Customers</h3><h2>{data.customers}</h2></div>
        <div className="stat"><h3>Total Orders</h3><h2>{data.orders}</h2></div>
        <div className="stat"><h3>Pending Orders</h3><h2>{data.pending}</h2></div>
        <div className="stat"><h3>Revenue (paid)</h3><h2>{money(data.revenue)}</h2></div>
      </div>

      <div className="chart-grid">
        <div className="panel">
          <h3>Revenue — last 7 days</h3>
          <div className="bars">
            {data.revenueByDay.map((d) => (
              <div className="bar-col" key={d.label} title={money(d.revenue)}>
                <div className="bar" style={{ height: `${(d.revenue / maxRevenue) * 100}%` }} />
                <small>{d.label}</small>
              </div>
            ))}
          </div>
        </div>

        <div className="panel">
          <h3>Orders by status</h3>
          {data.byStatus.length === 0 && <p>No orders yet.</p>}
          {data.byStatus.map((s) => (
            <div className="hbar" key={s.status}>
              <span>{s.status}</span>
              <div><i style={{ width: `${(s.count / maxStatus) * 100}%` }} /></div>
              <b>{s.count}</b>
            </div>
          ))}
        </div>

        <div className="panel">
          <h3>Top services</h3>
          {data.topServices.length === 0 && <p>No data yet.</p>}
          <ol>
            {data.topServices.map((s) => (
              <li key={s.name}>{s.name} — {s.quantity} items</li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}
