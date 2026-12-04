const express = require("express");
const { z } = require("zod");
const db = require("../db");
const { verifyToken, allowRoles } = require("../middleware/auth");
const validate = require("../middleware/validate");
const { getPaging } = require("../utils/paging");

const router = express.Router();

const customerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(100),
  phone: z.string().trim().regex(/^[0-9+\-\s]{7,20}$/, "Enter a valid phone number").or(z.literal("")).default(""),
  address: z.string().trim().max(300).default(""),
});

const SORTS = {
  newest: "id DESC",
  oldest: "id ASC",
  name_asc: "name ASC",
  name_desc: "name DESC",
};

router.get("/", verifyToken, allowRoles("admin", "employee"), async (req, res) => {
  const { search = "", sort = "newest" } = req.query;
  const { page, limit, offset } = getPaging(req.query);
  const orderBy = SORTS[sort] || SORTS.newest;
  const like = `%${search}%`;

  const [rows, count] = await Promise.all([
    db.query(
      `SELECT * FROM customers
       WHERE name ILIKE $1 OR phone ILIKE $1
       ORDER BY ${orderBy} LIMIT $2 OFFSET $3`,
      [like, limit, offset],
    ),
    db.query(
      "SELECT COUNT(*) FROM customers WHERE name ILIKE $1 OR phone ILIKE $1",
      [like],
    ),
  ]);

  res.json({ customers: rows.rows, total: Number(count.rows[0].count), page, limit });
});

router.post("/", verifyToken, allowRoles("admin", "employee"), validate(customerSchema), async (req, res) => {
  const { name, phone, address } = req.body;
  const result = await db.query(
    "INSERT INTO customers (name, phone, address) VALUES ($1, $2, $3) RETURNING *",
    [name, phone, address],
  );
  res.status(201).json(result.rows[0]);
});

router.put("/:id", verifyToken, allowRoles("admin", "employee"), validate(customerSchema), async (req, res) => {
  const { name, phone, address } = req.body;
  const result = await db.query(
    "UPDATE customers SET name=$1, phone=$2, address=$3 WHERE id=$4 RETURNING *",
    [name, phone, address, req.params.id],
  );

  if (!result.rows.length) {
    return res.status(404).json({ message: "Customer not found" });
  }

  res.json(result.rows[0]);
});

router.delete("/:id", verifyToken, allowRoles("admin"), async (req, res) => {
  try {
    await db.query("DELETE FROM customers WHERE id=$1", [req.params.id]);
    res.json({ message: "Customer deleted" });
  } catch (error) {
    if (error.code === "23503") {
      return res.status(400).json({ message: "Cannot delete a customer who has orders" });
    }
    throw error;
  }
});

module.exports = router;
