const express = require("express");
const db = require("../db");
const { verifyToken, allowRoles } = require("../middleware/auth");

const router = express.Router();

// ADMIN / EMPLOYEE DASHBOARD
router.get("/", verifyToken, allowRoles("admin", "employee"), async (req, res) => {
  const [totals, revenueByDay, byStatus, topServices] = await Promise.all([
    db.query(`
      SELECT
        (SELECT COUNT(*) FROM customers) AS customers,
        (SELECT COUNT(*) FROM orders) AS orders,
        (SELECT COUNT(*) FROM orders WHERE status != 'Delivered') AS pending,
        (SELECT COALESCE(SUM(amount), 0) FROM payments WHERE payment_status = 'Paid') AS revenue`),
    // Last 7 days, including days with no sales
    db.query(`
      SELECT to_char(d, 'Dy DD') AS label, COALESCE(SUM(p.amount), 0) AS revenue
      FROM generate_series(CURRENT_DATE - 6, CURRENT_DATE, '1 day') AS d
      LEFT JOIN orders o ON o.created_at::date = d::date
      LEFT JOIN payments p ON p.order_id = o.id AND p.payment_status = 'Paid'
      GROUP BY d ORDER BY d`),
    db.query("SELECT status, COUNT(*) AS count FROM orders GROUP BY status"),
    db.query(`
      SELECT s.name, SUM(oi.quantity) AS quantity
      FROM order_items oi JOIN services s ON s.id = oi.service_id
      GROUP BY s.name ORDER BY quantity DESC LIMIT 5`),
  ]);

  const t = totals.rows[0];

  res.json({
    customers: Number(t.customers),
    orders: Number(t.orders),
    pending: Number(t.pending),
    revenue: Number(t.revenue),
    revenueByDay: revenueByDay.rows.map((r) => ({ label: r.label, revenue: Number(r.revenue) })),
    byStatus: byStatus.rows.map((r) => ({ status: r.status, count: Number(r.count) })),
    topServices: topServices.rows.map((r) => ({ name: r.name, quantity: Number(r.quantity) })),
  });
});

// CUSTOMER DASHBOARD (their own numbers only)
router.get("/customer", verifyToken, allowRoles("customer"), async (req, res) => {
  const result = await db.query(
    `SELECT COUNT(o.id) AS orders,
            COUNT(o.id) FILTER (WHERE o.status != 'Delivered') AS active,
            COUNT(o.id) FILTER (WHERE o.status = 'Delivered') AS delivered,
            COALESCE(SUM(o.total), 0) AS spent
     FROM customers c LEFT JOIN orders o ON o.customer_id = c.id
     WHERE c.user_id = $1`,
    [req.user.id],
  );

  const r = result.rows[0];

  res.json({
    orders: Number(r.orders),
    active: Number(r.active),
    delivered: Number(r.delivered),
    spent: Number(r.spent),
  });
});

module.exports = router;
