const express = require("express");
const { z } = require("zod");
const db = require("../db");
const { verifyToken, allowRoles } = require("../middleware/auth");
const validate = require("../middleware/validate");
const { getPaging } = require("../utils/paging");

const router = express.Router();

const STATUSES = ["Received", "Washing", "Drying", "Ironing", "Ready", "Delivered"];

const phoneRule = z.string().trim().regex(/^[0-9+\-\s]{7,20}$/, "Enter a valid phone number");

const checkoutSchema = z.object({
  items: z
    .array(
      z.object({
        service_id: z.coerce.number().int().positive(),
        quantity: z.coerce.number().int().min(1, "Quantity must be at least 1").max(100),
      }),
    )
    .min(1, "Your cart is empty"),
  delivery_address: z.string().trim().min(5, "Enter a complete delivery address").max(300),
  delivery_phone: phoneRule,
  payment_method: z.enum(["Cash", "Online"], { message: "Choose a payment method" }),
});

const adminOrderSchema = z.object({
  customer_id: z.coerce.number().int().positive("Select a customer"),
  service_id: z.coerce.number().int().positive("Select a service"),
  clothes: z.string().trim().min(2, "Describe the clothes").max(200),
  quantity: z.coerce.number().int().min(1, "Quantity must be at least 1").max(100),
});

const statusSchema = z.object({
  status: z.enum(STATUSES, { message: "Invalid order status" }),
});

const paymentSchema = z.object({
  payment_status: z.enum(["Pending", "Paid"], { message: "Invalid payment status" }),
});

const SORTS = {
  newest: "o.created_at DESC",
  oldest: "o.created_at ASC",
  total_high: "o.total DESC",
  total_low: "o.total ASC",
};

const isStaff = (user) => user.role === "admin" || user.role === "employee";

// LIST ORDERS: search + status filter + sort + pagination.
// Customers only ever see their own orders.
router.get("/", verifyToken, async (req, res) => {
  const { search = "", status = "", sort = "newest" } = req.query;
  const { page, limit, offset } = getPaging(req.query);
  const orderBy = SORTS[sort] || SORTS.newest;

  const where = `
    WHERE (c.name ILIKE $1 OR o.clothes ILIKE $1 OR o.id::text = $2)
      AND ($3 = '' OR o.status = $3)
      AND ($4 IN ('admin', 'employee') OR c.user_id = $5)`;

  const filters = [`%${search}%`, search.trim(), status, req.user.role, req.user.id];

  const [rows, count] = await Promise.all([
    db.query(
      `SELECT o.*, c.name AS customer_name, p.payment_status, p.payment_method,
              COALESCE((
                SELECT json_agg(json_build_object(
                  'service_name', s.name,
                  'quantity', oi.quantity,
                  'unit_price', oi.unit_price,
                  'subtotal', oi.subtotal))
                FROM order_items oi JOIN services s ON s.id = oi.service_id
                WHERE oi.order_id = o.id), '[]'::json) AS items
       FROM orders o
       JOIN customers c ON c.id = o.customer_id
       LEFT JOIN payments p ON p.order_id = o.id
       ${where}
       ORDER BY ${orderBy}
       LIMIT $6 OFFSET $7`,
      [...filters, limit, offset],
    ),
    db.query(
      `SELECT COUNT(*) FROM orders o JOIN customers c ON c.id = o.customer_id ${where}`,
      filters,
    ),
  ]);

  res.json({ orders: rows.rows, total: Number(count.rows[0].count), page, limit });
});

// ONE ORDER with items and status timeline (customers: own orders only)
router.get("/:id", verifyToken, async (req, res) => {
  const id = parseInt(req.params.id, 10);

  if (!Number.isInteger(id)) {
    return res.status(400).json({ message: "Invalid order id" });
  }

  const orderResult = await db.query(
    `SELECT o.*, c.name AS customer_name, c.user_id, p.payment_status, p.payment_method
     FROM orders o
     JOIN customers c ON c.id = o.customer_id
     LEFT JOIN payments p ON p.order_id = o.id
     WHERE o.id = $1`,
    [id],
  );

  const order = orderResult.rows[0];

  // Same 404 whether it doesn't exist or belongs to someone else
  if (!order || (!isStaff(req.user) && order.user_id !== req.user.id)) {
    return res.status(404).json({ message: "Order not found" });
  }

  const [items, history] = await Promise.all([
    db.query(
      `SELECT s.name AS service_name, oi.quantity, oi.unit_price, oi.subtotal
       FROM order_items oi JOIN services s ON s.id = oi.service_id
       WHERE oi.order_id = $1 ORDER BY oi.id`,
      [id],
    ),
    db.query(
      `SELECT status, changed_at FROM order_status_history
       WHERE order_id = $1 ORDER BY changed_at, id`,
      [id],
    ),
  ]);

  delete order.user_id;
  res.json({ ...order, items: items.rows, history: history.rows });
});

// CUSTOMER CHECKOUT (one transaction: order + items + payment + first timeline entry)
router.post("/checkout", verifyToken, allowRoles("customer"), validate(checkoutSchema), async (req, res) => {
  const { items, delivery_address, delivery_phone, payment_method } = req.body;
  const client = await db.connect();

  try {
    await client.query("BEGIN");

    const customerResult = await client.query(
      "SELECT id FROM customers WHERE user_id=$1",
      [req.user.id],
    );

    if (!customerResult.rows.length) {
      throw new Error("Customer profile not found");
    }

    // Merge duplicate services, then read real prices from the database
    const merged = new Map();
    for (const item of items) {
      merged.set(item.service_id, (merged.get(item.service_id) || 0) + item.quantity);
    }

    const serviceResult = await client.query(
      "SELECT id, name, price FROM services WHERE id = ANY($1::int[])",
      [[...merged.keys()]],
    );

    if (serviceResult.rows.length !== merged.size) {
      throw new Error("One or more services no longer exist");
    }

    let total = 0;
    let totalQuantity = 0;
    const lines = serviceResult.rows.map((service) => {
      const quantity = merged.get(service.id);
      const unitPrice = Number(service.price);
      total += unitPrice * quantity;
      totalQuantity += quantity;
      return { service, quantity, unitPrice, subtotal: unitPrice * quantity };
    });

    const summary = lines.map((l) => `${l.service.name} x ${l.quantity}`).join(", ");

    const orderResult = await client.query(
      `INSERT INTO orders (customer_id, service_id, clothes, quantity, total, delivery_address, delivery_phone)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
      [customerResult.rows[0].id, lines[0].service.id, summary, totalQuantity, total, delivery_address, delivery_phone],
    );

    const orderId = orderResult.rows[0].id;

    for (const l of lines) {
      await client.query(
        `INSERT INTO order_items (order_id, service_id, quantity, unit_price, subtotal)
         VALUES ($1, $2, $3, $4, $5)`,
        [orderId, l.service.id, l.quantity, l.unitPrice, l.subtotal],
      );
    }

    // Online payment is simulated (no card data is ever collected or stored)
    const isOnline = payment_method === "Online";

    await client.query(
      `INSERT INTO payments (order_id, amount, payment_status, payment_method)
       VALUES ($1, $2, $3, $4)`,
      [orderId, total, isOnline ? "Paid" : "Pending", isOnline ? "Simulated Online" : "Cash on Delivery"],
    );

    await client.query(
      "INSERT INTO order_status_history (order_id, status, changed_by) VALUES ($1, 'Received', $2)",
      [orderId, req.user.id],
    );

    await client.query("COMMIT");

    res.status(201).json({
      message: "Order placed successfully",
      order_id: orderId,
      total,
      payment_status: isOnline ? "Paid" : "Pending",
    });
  } catch (error) {
    await client.query("ROLLBACK");
    res.status(400).json({ message: error.message || "Checkout failed" });
  } finally {
    client.release();
  }
});

// STAFF: create an order for a walk-in customer
router.post("/", verifyToken, allowRoles("admin", "employee"), validate(adminOrderSchema), async (req, res) => {
  const { customer_id, service_id, clothes, quantity } = req.body;
  const client = await db.connect();

  try {
    await client.query("BEGIN");

    const service = await client.query("SELECT price FROM services WHERE id=$1", [service_id]);
    if (!service.rows.length) {
      await client.query("ROLLBACK");
      return res.status(404).json({ message: "Service not found" });
    }

    const customer = await client.query("SELECT id FROM customers WHERE id=$1", [customer_id]);
    if (!customer.rows.length) {
      await client.query("ROLLBACK");
      return res.status(404).json({ message: "Customer not found" });
    }

    const unitPrice = Number(service.rows[0].price);
    const total = unitPrice * quantity;

    const orderResult = await client.query(
      `INSERT INTO orders (customer_id, service_id, clothes, quantity, total)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [customer_id, service_id, clothes, quantity, total],
    );
    const order = orderResult.rows[0];

    await client.query(
      `INSERT INTO order_items (order_id, service_id, quantity, unit_price, subtotal)
       VALUES ($1, $2, $3, $4, $5)`,
      [order.id, service_id, quantity, unitPrice, total],
    );
    await client.query("INSERT INTO payments (order_id, amount) VALUES ($1, $2)", [order.id, total]);
    await client.query(
      "INSERT INTO order_status_history (order_id, status, changed_by) VALUES ($1, 'Received', $2)",
      [order.id, req.user.id],
    );

    await client.query("COMMIT");
    res.status(201).json(order);
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
});

// STAFF: update status (also writes a timeline entry)
router.put("/:id/status", verifyToken, allowRoles("admin", "employee"), validate(statusSchema), async (req, res) => {
  const client = await db.connect();

  try {
    await client.query("BEGIN");

    const result = await client.query(
      "UPDATE orders SET status=$1 WHERE id=$2 RETURNING *",
      [req.body.status, req.params.id],
    );

    if (!result.rows.length) {
      await client.query("ROLLBACK");
      return res.status(404).json({ message: "Order not found" });
    }

    await client.query(
      "INSERT INTO order_status_history (order_id, status, changed_by) VALUES ($1, $2, $3)",
      [req.params.id, req.body.status, req.user.id],
    );

    await client.query("COMMIT");
    res.json(result.rows[0]);
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
});

// ADMIN: update payment status
router.put("/:id/payment", verifyToken, allowRoles("admin"), validate(paymentSchema), async (req, res) => {
  const result = await db.query(
    "UPDATE payments SET payment_status=$1 WHERE order_id=$2 RETURNING *",
    [req.body.payment_status, req.params.id],
  );

  if (!result.rows.length) {
    return res.status(404).json({ message: "Payment not found" });
  }

  res.json(result.rows[0]);
});

// ADMIN: delete order
router.delete("/:id", verifyToken, allowRoles("admin"), async (req, res) => {
  await db.query("DELETE FROM orders WHERE id=$1", [req.params.id]);
  res.json({ message: "Order deleted" });
});

module.exports = router;
